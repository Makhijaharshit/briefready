import { readdir, readFile } from "node:fs/promises";

// This command makes live provider calls. Run it manually only when tuning prompts.
const samplesDir = new URL("../test/samples/", import.meta.url);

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
  const samples = await readSamples();
  if (process.argv.includes("--check")) {
    console.log(`Checked ${samples.length} sample files.`);
    return;
  }

  const { callLLM } = await import("../server/llm.js");
  const { buildAnalysis } = await import("../shared/normalise.js");
  if (typeof callLLM !== "function" || typeof buildAnalysis !== "function") {
    throw new Error("The server and shared analysis handoffs are not ready.");
  }

  for (const { file, text } of samples) {
    try {
      const output = await callLLM(text);
      const analysis = buildAnalysis(output, text);
      // Report counts without logging client text or model-generated content.
      const counts = Object.fromEntries(["confirmed", "unclear", "missing"].map(
        (status) => [status, analysis.items.filter((item) => item.status === status).length],
      ));
      console.log(file, output.isProjectRequest ? counts : "Not a project request");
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
