import { RateLimitError, type Ask } from "./director";

const CHAT_URL = "https://api.sarvam.ai/v2/chat/completions";

/** Asks the Sarvam LLM for JSON matching a schema. Throws on any failure. */
export function sarvamAsk(signal?: AbortSignal): Ask {
  return async ({ system, user, schema, temperature, maxTokens }) => {
    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey) throw new Error("SARVAM_API_KEY is not set");

    const timeout = AbortSignal.timeout(12_000);
    const response = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.SARVAM_CHAT_MODEL || "sarvam-105b-conversations",
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "reply", strict: true, schema },
        },
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (response.status === 429)
      throw new RateLimitError("Sarvam chat rate limit exceeded");
    if (!response.ok)
      throw new Error(
        `Sarvam chat error ${response.status}: ${await response.text()}`,
      );
    const body = await response.json();
    return JSON.parse(body.choices[0].message.content);
  };
}
