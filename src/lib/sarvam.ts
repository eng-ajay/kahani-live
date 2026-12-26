const API_URL = "https://api.sarvam.ai";

export const MAX_TTS_CHARS = 500;

/** Emotion tags supported by Bulbul v4 Pro. Any other tag is read aloud. */
export const EMOTIONS = [
  "happy",
  "sad",
  "angry",
  "fear",
  "confused",
  "lust",
  "whisper",
  "shout",
] as const;
export type Emotion = (typeof EMOTIONS)[number];

export const LANGUAGES = [
  "hi-IN",
  "en-IN",
  "bn-IN",
  "ta-IN",
  "te-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "mr-IN",
  "pa-IN",
  "od-IN",
] as const;
export type Language = (typeof LANGUAGES)[number];

const TAGS = new RegExp(
  `(\\[(LAUGH|CRY|SIGH|COUGH)\\]|</?(${EMOTIONS.join("|")})>)`,
  "g",
);

export type TtsLine = {
  /** May contain sound tags: [LAUGH] [CRY] [SIGH] [COUGH]. */
  text: string;
  /** Bulbul v4 voice id, e.g. "mukul_hi_suspense". */
  speaker: string;
  language: Language;
  emotion?: Emotion;
};

/** Text as sent to Bulbul. Only v4 Pro understands tags, so other models get none. */
function toScript(line: TtsLine, model: string): string {
  if (model !== "bulbul:v4-pro") {
    return line.text.replace(TAGS, "").replace(/ {2,}/g, " ").trim();
  }
  return line.emotion ? `<${line.emotion}>${line.text}` : line.text;
}

/** Every Sarvam call goes through here, so the key is read in one place. */
function callSarvam(
  path: string,
  body: FormData | object,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<Response> {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) throw new Error("SARVAM_API_KEY is not set");

  const isForm = body instanceof FormData;
  const timeout = AbortSignal.timeout(timeoutMs);
  return fetch(API_URL + path, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      ...(isForm ? {} : { "Content-Type": "application/json" }),
    },
    body: isForm ? body : JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
}

/** Sarvam answered with an error status. */
export class SarvamError extends Error {
  constructor(
    readonly status: number,
    detail: string,
  ) {
    super(`Sarvam returned ${status}: ${detail}`);
  }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  if (!response.ok)
    throw new SarvamError(response.status, await response.text());
  return response.json();
}

/** Calls Sarvam text-to-speech. The response body is an MP3 stream when `ok`. */
export function streamSpeech(
  line: TtsLine,
  signal?: AbortSignal,
): Promise<Response> {
  const model = process.env.SARVAM_TTS_MODEL || "bulbul:v4-pro";
  return callSarvam(
    "/text-to-speech/stream",
    {
      text: toScript(line, model),
      language_code: line.language,
      model,
      speaker: line.speaker,
    },
    90_000,
    signal,
  );
}

/** Speech to text with Saaras. Keeps Hinglish-style mixing. Max 30 seconds of audio. */
export async function transcribe(
  audio: Blob,
  language: Language,
  signal?: AbortSignal,
): Promise<string> {
  // Browsers send "audio/webm;codecs=opus". Only the first part is a file type.
  const type = audio.type.split(";")[0] || "audio/webm";
  const form = new FormData();
  form.set("file", new Blob([audio], { type }), `speech.${type.split("/")[1]}`);
  form.set("model", "saaras:v4");
  form.set("mode", "codemix");
  form.set("language_code", language);
  // No keyterms: with them, Saaras turns silence and noise into one of the terms.

  const result = await readJson(
    await callSarvam("/speech-to-text", form, 30_000, signal),
  );
  return typeof result.transcript === "string" ? result.transcript.trim() : "";
}

/** Asks Sarvam 105B for JSON that matches `schema`. */
export async function chatJson<T>(
  system: string,
  user: string,
  schema: object,
  signal?: AbortSignal,
): Promise<T> {
  // The model sometimes pads its JSON until it runs out of tokens. Asking again fixes it.
  for (let attempt = 1; ; attempt++) {
    const result = (await readJson(
      await callSarvam(
        "/v2/chat/completions",
        {
          model: "sarvam-105b-conversations",
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          temperature: 0.5,
          max_tokens: 900,
          response_format: {
            type: "json_schema",
            json_schema: { name: "reply", strict: true, schema },
          },
        },
        20_000,
        signal,
      ),
    )) as { choices?: { message?: { content?: string } }[] };

    try {
      return JSON.parse(result.choices?.[0]?.message?.content ?? "") as T;
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
}
