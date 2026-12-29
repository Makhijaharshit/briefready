import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { SYSTEM_PROMPT, buildUserMessage } from "./prompt.js";
import { LlmOutput } from "../shared/schema.js";

const TIMEOUT_MS = 30_000;
const DEFAULT_DAILY_LIMIT = 100;

// Every error the API can return: code -> HTTP status and the message the user sees.
export const ERRORS = {
  INVALID_INPUT: { status: 400, message: "Please enter a request between 20 and 4,000 characters." },
  NOT_A_PROJECT: { status: 422, message: "This does not look like a project request." },
  RATE_LIMITED: { status: 429, message: "Too many requests. Please wait a minute and try again." },
  AI_BAD_OUTPUT: { status: 502, message: "The AI gave an unusable answer. Please try again." },
  AI_UNAVAILABLE: { status: 503, message: "The AI service is not available right now. Please try again later." },
  AI_TIMEOUT: { status: 504, message: "The AI took too long to answer. Please try again." },
};

export function apiError(code) {
  return Object.assign(new Error(ERRORS[code].message), { code });
}

// The JSON schema the AI must follow, without the $schema line.
function outputSchema() {
  const { $schema, ...jsonSchema } = z.toJSONSchema(LlmOutput);
  return jsonSchema;
}

// Each provider returns { raw, tokensIn, tokensOut }. `raw` is the AI's JSON text.
// A provider throws an error with status 429 when it is out of quota.
const PROVIDERS = { gemini: callGemini, groq: callGroq, fake: callFake };

async function callGemini({ model, apiKey, text, signal }) {
  const response = await new GoogleGenAI({ apiKey }).models.generateContent({
    model,
    contents: buildUserMessage(text),
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: outputSchema(),
      abortSignal: signal,
    },
  });
  const usage = response.usageMetadata;
  return { raw: response.text, tokensIn: usage?.promptTokenCount, tokensOut: usage?.candidatesTokenCount };
}

async function callGroq({ model, apiKey, text, signal }) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      // The free plan allows 8,000 tokens a minute, counting the prompt plus this limit.
      max_completion_tokens: 4500,
      reasoning_effort: "low", // leaves more of the limit for the answer itself
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserMessage(text) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "brief", strict: true, schema: outputSchema() },
      },
    }),
    signal,
  });
  if (!response.ok) {
    const details = await response.json().catch(() => null);
    // Groq answers 400 with this code when the AI's JSON was cut off or did not fit the schema.
    const code = details?.error?.code === "json_validate_failed" ? "AI_BAD_OUTPUT" : undefined;
    throw Object.assign(new Error("Groq request failed"), { status: response.status, code });
  }
  const body = await response.json();
  return {
    raw: body.choices?.[0]?.message?.content,
    tokensIn: body.usage?.prompt_tokens,
    tokensOut: body.usage?.completion_tokens,
  };
}

// For testing without an API key. LLM_MODEL picks what happens:
// ok, bad_json, timeout, no_quota or not_a_project.
async function callFake({ model, signal }) {
  if (model === "bad_json") return { raw: "{ not json", tokensIn: 0, tokensOut: 0 };
  if (model === "no_quota") throw Object.assign(new Error("Fake quota error"), { status: 429 });
  if (model === "timeout") {
    await new Promise((resolve, reject) => {
      const keepAlive = setInterval(() => {}, 1000);
      signal.addEventListener("abort", () => {
        clearInterval(keepAlive);
        reject(signal.reason);
      });
    });
  }
  // The saved sample, turned back into the shape the AI returns.
  const { default: sample } = await import("../client/src/sample.json", { with: { type: "json" } });
  const { project, items, deliverables } = sample.analysis;
  const output = {
    isProjectRequest: model !== "not_a_project",
    project,
    items: items.map((i) => ({ ...i, key: i.id, quote: i.evidence?.quote ?? null, affects: [] })),
    deliverables: deliverables.map((d) => ({ ...d, key: d.id })),
    contradictions: [],
    exclusions: [],
  };
  return { raw: JSON.stringify(output), tokensIn: 0, tokensOut: 0 };
}

// prefix is "" for the main provider and "FALLBACK_" for the second one.
function readConfig(prefix) {
  return {
    provider: process.env[`${prefix}LLM_PROVIDER`],
    model: process.env[`${prefix}LLM_MODEL`],
    apiKey: process.env[`${prefix}LLM_API_KEY`],
  };
}

function isReady({ provider, model, apiKey }) {
  if (!Object.hasOwn(PROVIDERS, provider ?? "")) return false;
  if (provider === "fake") return true;
  return Boolean(model && apiKey);
}

async function attempt(config, text) {
  const start = Date.now();
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let tokens = "";
  let result = "ok";
  try {
    const { raw, tokensIn, tokensOut } = await PROVIDERS[config.provider]({ ...config, text, signal });
    tokens = ` tokensIn=${tokensIn} tokensOut=${tokensOut}`;
    try {
      return LlmOutput.parse(JSON.parse(raw));
    } catch {
      throw apiError("AI_BAD_OUTPUT");
    }
  } catch (cause) {
    const code = cause.code === "AI_BAD_OUTPUT" ? cause.code : signal.aborted ? "AI_TIMEOUT" : "AI_UNAVAILABLE";
    result = `${code} providerStatus=${cause.status ?? "none"}`;
    throw Object.assign(apiError(code), { outOfQuota: cause.status === 429 });
  } finally {
    // Never log the text, the AI's output or cause.message, which can contain them.
    console.log(`llm provider=${config.provider} result=${result} ms=${Date.now() - start}${tokens}`);
  }
}

// Kept in memory, so it resets when the server restarts. A day is a UTC day.
const usage = { day: "", count: 0 };

function takeDailySlot() {
  const day = new Date().toISOString().slice(0, 10);
  if (usage.day !== day) Object.assign(usage, { day, count: 0 });
  const limit = Number(process.env.MAX_DAILY_ANALYSES || DEFAULT_DAILY_LIMIT);
  // Written as !(a < b) so that a mistyped limit blocks calls instead of removing the limit.
  if (!(usage.count < limit)) {
    console.log("llm daily limit reached");
    throw apiError("AI_UNAVAILABLE");
  }
  usage.count++;
}

// Returns validated LlmOutput, or throws an error with a `code` from ERRORS.
// Makes at most two attempts in total.
export async function callLLM(text) {
  const main = readConfig("");
  const fallback = readConfig("FALLBACK_");
  if (!isReady(main)) {
    console.log("llm not configured: check LLM_PROVIDER, LLM_MODEL and LLM_API_KEY");
    throw apiError("AI_UNAVAILABLE");
  }
  takeDailySlot();

  try {
    return await attempt(main, text);
  } catch (error) {
    const hasFallback = isReady(fallback);
    if (error.outOfQuota && !hasFallback) throw error;
    return attempt(hasFallback ? fallback : main, text);
  }
}
