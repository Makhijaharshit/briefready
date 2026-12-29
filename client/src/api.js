export async function checkHealth() {
  const res = await fetch("/api/health");
  if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
  return res.json();
}

// Returns the Analysis, or throws an error with `code` and `message` (PRD section 11).
export async function analyzeRequest(text) {
  let body = null;
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    body = await res.json();
  } catch {
    // Server unreachable, or the reply was not JSON. Handled below.
  }
  if (body?.analysis) return body.analysis;
  const { code, message } = body?.error ?? {
    code: "AI_UNAVAILABLE",
    message: "Could not reach the server. Please try again.",
  };
  throw Object.assign(new Error(message), { code });
}
