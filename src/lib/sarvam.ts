const TTS_STREAM_URL = "https://api.sarvam.ai/text-to-speech/stream";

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

/** Calls Sarvam text-to-speech. The response body is an MP3 stream when `ok`. */
export function streamSpeech(
  line: TtsLine,
  signal?: AbortSignal,
): Promise<Response> {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) throw new Error("SARVAM_API_KEY is not set");
  const model = process.env.SARVAM_TTS_MODEL || "bulbul:v4-pro";

  const timeout = AbortSignal.timeout(90_000);
  return fetch(TTS_STREAM_URL, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: toScript(line, model),
      language_code: line.language,
      model,
      speaker: line.speaker,
    }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
}
