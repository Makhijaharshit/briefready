import { fileURLToPath } from "node:url";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { apiError, callLLM, ERRORS } from "./llm.js";
// TEMP until step 3 merges. Then use: import { buildAnalysis } from "../shared/normalise.js".
import * as normalise from "../shared/normalise.js";

const app = express();
const port = process.env.PORT || 3000;

// The host's proxy passes on the visitor's IP. Without this, everyone shares one rate limit.
app.set("trust proxy", 1);

const errorBody = (code) => ({ error: { code, message: ERRORS[code].message } });

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.post(
  "/api/analyze",
  logRequest,
  rateLimit({ windowMs: 60_000, limit: 10, message: errorBody("RATE_LIMITED") }),
  express.json({ limit: "32kb" }),
  async (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    res.locals.textLength = text.length;
    if (text.length < 20 || text.length > 4000) throw apiError("INVALID_INPUT");

    const output = await callLLM(text);
    if (!output.isProjectRequest) throw apiError("NOT_A_PROJECT");
    res.json({ analysis: await toAnalysis(output, text) });
  },
);

// Express sends every error thrown above to this function.
app.use("/api", (error, req, res, next) => {
  if (res.headersSent) return next(error);
  let code = error.code;
  if (!Object.hasOwn(ERRORS, code ?? "")) {
    // express.json() errors (broken or oversized body) have a 4xx status.
    // Anything else means the AI's answer could not be turned into an analysis.
    code = error.status >= 400 && error.status < 500 ? "INVALID_INPUT" : "AI_BAD_OUTPUT";
    console.log(`analyze unexpected error=${error.name}`);
  }
  res.status(ERRORS[code].status).json(errorBody(code));
});

// The built React app, served from the same URL as the API.
app.use(express.static(fileURLToPath(new URL("../client/dist", import.meta.url))));

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server listening on port ${port}`);
  if (process.env.LLM_PROVIDER === "fake") console.log("WARNING: fake AI provider. Results are not real.");
});

// Logs numbers only, never the client's text.
function logRequest(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    console.log(`analyze status=${res.statusCode} ms=${Date.now() - start} textLength=${res.locals.textLength ?? 0}`);
  });
  next();
}

async function toAnalysis(output, text) {
  if (normalise.buildAnalysis) return normalise.buildAnalysis(output, text);
  // TEMP until step 3 merges: only the fake provider can get here, so return the saved sample.
  if (process.env.LLM_PROVIDER !== "fake") throw apiError("AI_UNAVAILABLE");
  const { default: sample } = await import("../client/src/sample.json", { with: { type: "json" } });
  return sample.analysis;
}
