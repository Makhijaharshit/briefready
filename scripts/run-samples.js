import { readdir, readFile, writeFile } from "node:fs/promises";
import { Analysis } from "../shared/schema.js";
import { verifyQuote } from "../shared/verifyQuote.js";

// This command makes live provider calls. Run it manually only when tuning prompts.
const samplesDir = new URL("../test/samples/", import.meta.url);
const starterUrl = new URL("../client/src/sample.json", import.meta.url);

// Expectations from PRD section 14. These are evaluated only in the manual live runner.
function storeChecks(output, analysis) {
  const has = (tag, status) => analysis.items.some((item) => item.tag === tag && item.status === status);
  return {
    project: output.isProjectRequest && analysis.project.type === "ecommerce",
    ...Object.fromEntries(["catalogue", "cart", "online_payment", "admin_panel", "mobile_support", "timeline"]
      .map((tag) => [`${tag} confirmed`, has(tag, "confirmed")])),
    ...Object.fromEntries(["discounts", "design_style"].map((tag) => [`${tag} unclear`, has(tag, "unclear")])),
    singleGateway: analysis.items.filter((item) => item.tag === "payment_gateway").length === 1,
  };
}

function sampleMatches(file, output, analysis) {
  const has = (tag, status) => analysis.items.some((item) => item.tag === tag && item.status === status);
  switch (file) {
    case "A-store.txt":
      return Object.values(storeChecks(output, analysis)).every(Boolean);
    case "B-portfolio.txt":
      return output.isProjectRequest && analysis.project.type === "other"
        && has("design_style", "unclear")
        && !analysis.items.some((item) => ["payment_gateway", "payment_methods", "online_payment"].includes(item.tag));
    case "C-access.txt":
      return output.isProjectRequest && analysis.contradictions.length === 1
        && analysis.contradictions[0].quotes.length >= 2;
    case "D-hinglish.txt":
      return output.isProjectRequest && analysis.project.type === "ecommerce"
        && has("design_style", "unclear") && analysis.items.some((item) => Boolean(item.evidence));
    case "F-question.txt":
      return !output.isProjectRequest;
    default:
      return null;
  }
}

function checkStarter(starter) {
  const { requestText, analysis } = starter;
  Analysis.parse(analysis);
  const quotes = [
    ...analysis.items.map((item) => item.evidence?.quote),
    ...analysis.exclusions.map((item) => item.quote),
    ...analysis.contradictions.flatMap((item) => item.quotes),
  ].filter(Boolean);
  if (quotes.some((quote) => verifyQuote(quote, requestText) !== quote)) {
    throw new Error("Starter quote check failed.");
  }
  const nodes = [...analysis.items, ...analysis.deliverables];
  const ids = new Set(nodes.map((node) => node.id));
  if (ids.size !== nodes.length || analysis.edges.some((edge) => !ids.has(edge.source) || !ids.has(edge.target))) {
    throw new Error("Starter node reference check failed.");
  }
  return quotes.length;
}

async function readSamples() {
  const files = (await readdir(samplesDir)).filter((name) => name.endsWith(".txt")).sort();
  if (!files.length) throw new Error("No sample files found.");
  return Promise.all(files.map(async (file) => {
    const text = (await readFile(new URL(file, samplesDir), "utf8")).trim();
    if (text.length < 20 || text.length > 4000) {
      throw new Error("Sample length is outside the supported range.");
    }
    return { file, text };
  }));
}

async function runSamples() {
  let samples = await readSamples();
  if (process.argv.includes("--check")) {
    const starter = JSON.parse(await readFile(starterUrl, "utf8"));
    const quotes = checkStarter(starter);
    console.log(`Checked ${samples.length} sample files and ${quotes} starter quotes, plus node references.`);
    return;
  }

  const sampleFlag = process.argv.indexOf("--sample");
  if (sampleFlag !== -1) {
    const selected = samples.find((sample) => sample.file === process.argv[sampleFlag + 1]);
    if (!selected) throw new Error("Sample file not found.");
    samples = [selected];
  }

  const { callLLM } = await import("../server/llm.js");
  const { buildAnalysis } = await import("../shared/normalise.js");
  if (typeof callLLM !== "function" || typeof buildAnalysis !== "function") {
    throw new Error("The server and shared analysis handoffs are not ready.");
  }

  // This command makes one live call and replaces the demo only after validation.
  if (process.argv.includes("--save-starter")) {
    const store = samples.find((sample) => sample.file === "A-store.txt");
    if (!store) throw new Error("Store sample is missing.");
    const output = await callLLM(store.text);
    if (!output.isProjectRequest) throw new Error("Store sample was not classified as a project.");
    const starter = { requestText: store.text, analysis: buildAnalysis(output, store.text) };
    checkStarter(starter);
    if (!sampleMatches(store.file, output, starter.analysis)) {
      throw new Error("Store sample does not meet the PRD expectations.");
    }
    await writeFile(starterUrl, JSON.stringify(starter, null, 2) + "\n", "utf8");
    console.log("Saved the validated store analysis as the demo sample.");
    return;
  }

  for (const { file, text } of samples) {
    try {
      const output = await callLLM(text);
      const analysis = buildAnalysis(output, text);
      // Report counts without logging client text or model-generated content.
      const counts = Object.fromEntries(["confirmed", "unclear", "missing"].map(
        (status) => [status, analysis.items.filter((item) => item.status === status).length],
      ));
      const matches = sampleMatches(file, output, analysis);
      console.log(file, output.isProjectRequest ? counts : "Not a project request",
        matches === null ? "" : matches ? "PRD expectations met" : "Review against PRD expectations");
      if (file === "A-store.txt" && matches === false) {
        const failed = Object.entries(storeChecks(output, analysis)).filter(([, passed]) => !passed).map(([name]) => name);
        console.log("Expected fields to review:", failed.join(", "));
      }
      if (matches === false) process.exitCode = 1;
    } catch {
      console.error(file, "Analysis failed.");
      process.exitCode = 1;
    }
  }
}

runSamples().catch(() => {
  console.error("Sample runner could not start. Check the server and shared analysis handoffs.");
  process.exitCode = 1;
});
