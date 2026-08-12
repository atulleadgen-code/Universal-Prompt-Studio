export interface ChatMessage {
  role: "user" | "model";
  text: string;
}

export interface GeminiResult {
  text: string;
  error?: string;
  rateLimited?: boolean;
}

export const GEMINI_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";

export class RateLimitError extends Error {
  retryAfterMs: number;
  constructor(retryAfterMs: number) {
    super("Gemini Free API rate limit reached (429).");
    this.retryAfterMs = retryAfterMs;
  }
}

export async function callGemini(
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  opts: {
    temperature?: number;
    systemPrompt?: string;
    signal?: AbortSignal;
  } = {},
): Promise<GeminiResult> {
  const contents = messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: opts.temperature ?? 0.7,
      maxOutputTokens: 4096,
    },
  };
  if (opts.systemPrompt) {
    body.systemInstruction = { parts: [{ text: opts.systemPrompt }] };
  }

  let res: Response;
  try {
    res = await fetch(
      `${GEMINI_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: opts.signal,
      },
    );
  } catch {
    if (opts.signal?.aborted) {
      return { text: "", error: "Request cancelled." };
    }
    return {
      text: "",
      error:
        "Network error: could not reach the Gemini API. Check your internet connection.",
    };
  }

  if (res.status === 429) {
    return {
      text: "",
      error: `Rate limit reached (429). Gemini Free Tier allows ~15 requests/minute. Please wait a moment before sending another message.`,
      rateLimited: true,
    };
  }

  if (res.status === 400 || res.status === 403) {
    let detail = "";
    try {
      const j = await res.json();
      detail = j?.error?.message ?? "";
    } catch {
      /* ignore */
    }
    const hint = detail.includes("API key")
      ? "The API key appears to be invalid. Open Settings and add a valid Gemini API key from Google AI Studio."
      : "The request was rejected by the Gemini API.";
    return { text: "", error: `${hint} ${detail}`.trim() };
  }

  if (!res.ok) {
    return {
      text: "",
      error: `Gemini API error (HTTP ${res.status}). Please try again.`,
    };
  }

  try {
    const json = await res.json();
    const text: string =
      json?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text ?? "")
        .join("") ?? "";
    if (!text) {
      return {
        text: "",
        error:
          json?.promptFeedback?.blockReason
            ? "The model blocked this request. Try rephrasing."
            : "The model returned an empty response. Try again.",
      };
    }
    return { text };
  } catch {
    return { text: "", error: "Failed to parse the Gemini response." };
  }
}

/** Validate that a key works before saving it. */
export async function testGeminiKey(
  apiKey: string,
  model: string,
): Promise<{ ok: boolean; message: string }> {
  const res = await callGemini(
    apiKey,
    model,
    [{ role: "user", text: "Reply with exactly: OK" }],
    { temperature: 0 },
  );
  if (res.error) return { ok: false, message: res.error };
  return { ok: true, message: "Connected. Your free API key works." };
}
