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
  /** pcm is 16-bit mono at 24 kHz, which can play before the line is complete. */
  format?: "mp3" | "pcm";
};

/** Voices that Bulbul v4 Pro does not have. */
const FLASH_VOICES =
  /_(ml|or)_|^(meenakshi_ta_narration|charan_te_companion|prajwal_kn_narration)$/;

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
  /** Null sends a GET request. */
  body: FormData | object | null,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<Response> {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) throw new Error("SARVAM_API_KEY is not set");

  const isForm = body instanceof FormData;
  const timeout = AbortSignal.timeout(timeoutMs);
  return fetch(API_URL + path, {
    method: body ? "POST" : "GET",
    headers: {
      "api-subscription-key": apiKey,
      ...(isForm || !body ? {} : { "Content-Type": "application/json" }),
    },
    body: isForm ? body : body && JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
}

/** Sarvam answered with an error status. */
export class SarvamError extends Error {
  readonly status: number;

  constructor(status: number, detail: string) {
    super(`Sarvam returned ${status}: ${detail}`);
    this.status = status;
  }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  if (!response.ok)
    throw new SarvamError(response.status, await response.text());
  return response.json();
}

/** Calls Sarvam text-to-speech. The response body is an audio stream when `ok`. */
export function streamSpeech(
  line: TtsLine,
  signal?: AbortSignal,
): Promise<Response> {
  const model = FLASH_VOICES.test(line.speaker)
    ? "bulbul:v4-flash"
    : process.env.SARVAM_TTS_MODEL || "bulbul:v4-pro";
  return callSarvam(
    "/text-to-speech/stream",
    {
      text: toScript(line, model),
      language_code: line.language,
      model,
      speaker: line.speaker,
      ...(line.format === "pcm" && {
        output_audio_codec: "linear16",
        speech_sample_rate: 24_000,
      }),
    },
    90_000,
    signal,
  );
}

async function hear(
  audio: Blob,
  language: Language | "unknown",
  mode: "codemix" | "transcribe",
  signal?: AbortSignal,
) {
  // Browsers send "audio/webm;codecs=opus". Only the first part is a file type.
  const type = audio.type.split(";")[0] || "audio/webm";
  const form = new FormData();
  form.set("file", new Blob([audio], { type }), `speech.${type.split("/")[1]}`);
  form.set("model", "saaras:v4");
  form.set("mode", mode);
  form.set("language_code", language);
  // No keyterms: with them, Saaras turns silence and noise into one of the terms.

  const result = await readJson(
    await callSarvam("/speech-to-text", form, 30_000, signal),
  );
  return {
    text: typeof result.transcript === "string" ? result.transcript.trim() : "",
    language: result.language_code,
    sure: Number(result.language_probability ?? 0),
  };
}

/** Speech to text with Saaras. Keeps Hinglish-style mixing. Max 30 seconds of audio. */
export async function transcribe(
  audio: Blob,
  language: Language,
  signal?: AbortSignal,
  /** transcribe writes English words in the script of the language. */
  mode: "codemix" | "transcribe" = "codemix",
): Promise<string> {
  return (await hear(audio, language, mode, signal)).text;
}

/**
 * Lets the player change the language by just talking in another one. A word or
 * two can be from any language, so those stay in the current one.
 */
export async function transcribeAny(
  audio: Blob,
  current: Language,
  signal?: AbortSignal,
): Promise<{ text: string; language: Language }> {
  const { text, language, sure } = await hear(
    audio,
    "unknown",
    "codemix",
    signal,
  );
  if (!text || language === current) return { text, language: current };
  const spoken = LANGUAGES.find((known) => known === language);
  if (spoken && sure >= 0.95 && text.split(/\s+/).length >= 3)
    return { text, language: spoken };
  return {
    text: await transcribe(audio, current, signal),
    language: current,
  };
}

/**
 * Turns a spoken note into clean text with Dictate. It drops "um" and false
 * starts, and spells the names in `vocabulary` as given.
 */
export async function dictate(
  audio: Blob,
  language: Language,
  vocabulary: { word: string; sounds_like?: string[] }[],
  signal?: AbortSignal,
): Promise<string> {
  const form = new FormData();
  form.set("file", audio, "note.wav");
  form.set("language_code", language);
  form.set("mode", "codemix");
  form.set("vocabulary", JSON.stringify(vocabulary));
  const result = await readJson(
    await callSarvam("/v2/dictate", form, 20_000, signal),
  );
  return typeof result.text === "string" ? result.text.trim() : "";
}

/** Mayura keeps slang right. Sarvam Translate steps in when it fails. */
const TRANSLATORS = [
  // modern-colloquial turned "sold chai to her" into "sold her chai".
  { model: "mayura:v1", mode: "classic-colloquial" },
  { model: "sarvam-translate:v1", mode: "formal" },
];

/** Translates one short line. */
export async function translate(
  text: string,
  from: Language,
  to: Language,
  signal?: AbortSignal,
): Promise<string> {
  let failure: unknown;
  for (const translator of TRANSLATORS) {
    try {
      const { translated_text: translated } = await readJson(
        await callSarvam(
          "/translate",
          {
            input: text,
            source_language_code: from,
            target_language_code: to,
            ...translator,
          },
          10_000,
          signal,
        ),
      );
      if (typeof translated === "string" && translated.trim())
        return translated.trim();
      failure = new Error(`${translator.model} gave no translation`);
    } catch (error) {
      if (signal?.aborted) throw error;
      failure = error;
    }
    console.warn(`${translator.model} failed:`, failure);
  }
  throw failure;
}

/** Reads the text on a photo or PDF with Document AI. Takes about 3 seconds. */
export async function readPaper(
  paper: File,
  language: Language,
  signal?: AbortSignal,
): Promise<string> {
  const form = new FormData();
  form.set("file", paper);
  form.set("language", language);
  form.set("output_format", "md");
  const { job_id: job } = await readJson(
    await callSarvam("/doc-ai/v1/job/parse", form, 20_000, signal),
  );

  for (let attempt = 0; attempt < 20; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    const { status } = await readJson(
      await callSarvam(`/doc-ai/v1/job/${job}/status`, null, 10_000, signal),
    );
    if (status === "failed" || status === "rejected") return "";
    if (status !== "completed" && status !== "partially_completed") continue;

    const { documents } = (await readJson(
      await callSarvam(`/doc-ai/v1/job/${job}/results`, null, 10_000, signal),
    )) as {
      documents?: { pages?: { blocks?: { text?: string }[] }[] }[];
    };
    return (documents ?? [])
      .flatMap(({ pages }) => pages ?? [])
      .flatMap(({ blocks }) => blocks ?? [])
      .map(({ text }) => text ?? "")
      .join(". ")
      .replace(/\s+/g, " ")
      .trim();
  }
  throw new Error("Document AI took too long");
}

/** Asks Sarvam Prism a yes or no question about `state`. */
export async function decide(
  state: string,
  question: string,
  signal?: AbortSignal,
): Promise<boolean> {
  const result = (await readJson(
    await callSarvam(
      "/v2/systemone",
      {
        model: "sarvam-prism",
        state,
        questions: { it: { type: "noul", instructions: question } },
      },
      3_000,
      signal,
    ),
  )) as { answers?: { it?: { noul?: number } } };
  const yes = result.answers?.it?.noul; // How likely "yes" is, from 0 to 1.
  if (typeof yes !== "number") throw new Error("Prism gave no answer");
  return yes >= 0.5;
}

/** Tried in order. Gemma runs on Sarvam Token Factory, for when 105B is stuck. */
const CHAT_MODELS = [
  "sarvam-105b-conversations",
  "gemma4",
  "sarvam-105b-conversations",
];

/** A good answer takes under a second, so after this the next model starts too. */
const ANSWER_MS = 1_500;

async function askModel<T>(
  model: string,
  system: string,
  user: string,
  schema: object,
  signal: AbortSignal,
  isGood: (answer: T) => boolean,
): Promise<T> {
  try {
    const result = (await readJson(
      await callSarvam(
        "/v2/chat/completions",
        {
          model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          temperature: 0.5,
          max_tokens: 900,
          // Without this, 105B often pads its JSON with empty lines until it
          // runs out of tokens. A higher value breaks the spelling in Tamil.
          frequency_penalty: 0.1,
          response_format: {
            type: "json_schema",
            json_schema: { name: "reply", strict: true, schema },
          },
        },
        10_000,
        signal,
      ),
    )) as { choices?: { message?: { content?: string } }[] };
    const answer = JSON.parse(result.choices?.[0]?.message?.content ?? "") as T;
    if (!isGood(answer)) throw new Error("The answer did not pass the check");
    return answer;
  } catch (error) {
    if (!signal.aborted) console.warn(`${model} failed:`, String(error));
    throw error;
  }
}

/**
 * Asks Sarvam 105B for JSON that matches `schema`. When it fails or is slow, the
 * next model starts as well, and the first answer that `isGood` wins.
 */
export async function chatJson<T extends object>(
  system: string,
  user: string,
  schema: object,
  {
    signal,
    nextAfter = ANSWER_MS,
    isGood = () => true,
  }: {
    signal?: AbortSignal;
    nextAfter?: number;
    isGood?: (answer: T) => boolean;
  } = {},
): Promise<T> {
  const done = new AbortController();
  const stop = AbortSignal.any([done.signal, ...(signal ? [signal] : [])]);
  const tries: Promise<T>[] = [];
  try {
    for (const model of CHAT_MODELS) {
      const latest = askModel<T>(model, system, user, schema, stop, isGood);
      tries.push(latest);
      const answer = await Promise.race([
        Promise.any(tries).catch(() => null),
        latest.catch(() => null),
        new Promise<null>((resolve) => setTimeout(resolve, nextAfter, null)),
      ]);
      if (answer) return answer;
      signal?.throwIfAborted();
    }
    return await Promise.any(tries);
  } catch (error) {
    throw error instanceof AggregateError ? error.errors.at(-1) : error;
  } finally {
    done.abort();
  }
}
