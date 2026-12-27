import {
  EMOTIONS,
  LANGUAGES,
  MAX_TTS_CHARS,
  streamSpeech,
  type TtsLine,
} from "@/lib/sarvam";

export const maxDuration = 90;

function parseLine(body: unknown): TtsLine | string {
  if (typeof body !== "object" || body === null) return "Body must be JSON";
  const { text, speaker, language, emotion, format } = body as Record<
    string,
    unknown
  >;

  if (typeof text !== "string" || !text.trim()) return "text is required";
  // Bulbul counts the emotion tag towards its limit.
  const tagLength = typeof emotion === "string" ? emotion.length + 2 : 0;
  if (text.length + tagLength > MAX_TTS_CHARS)
    return `text must be at most ${MAX_TTS_CHARS} characters, tags included`;
  if (typeof speaker !== "string" || !/^[a-z0-9_]{1,64}$/.test(speaker))
    return "speaker must be a Bulbul v4 voice id";
  if (!LANGUAGES.includes(language as TtsLine["language"]))
    return `language must be one of: ${LANGUAGES.join(", ")}`;
  if (
    emotion !== undefined &&
    !EMOTIONS.includes(emotion as (typeof EMOTIONS)[number])
  )
    return `emotion must be one of: ${EMOTIONS.join(", ")}`;
  if (format !== undefined && format !== "mp3" && format !== "pcm")
    return "format must be mp3 or pcm";

  return { text, speaker, language, emotion, format } as TtsLine;
}

/** One story line in, MP3 or raw audio out, streamed as Bulbul makes it. */
export async function POST(request: Request) {
  const line = parseLine(await request.json().catch(() => null));
  if (typeof line === "string")
    return Response.json({ error: line }, { status: 400 });

  let upstream: Response;
  try {
    upstream = await streamSpeech(line, request.signal);
  } catch (error) {
    console.error("Sarvam TTS request failed:", error);
    return Response.json({ error: "Speech service failed" }, { status: 502 });
  }

  if (!upstream.ok) {
    console.error("Sarvam TTS error:", upstream.status, await upstream.text());
    const status = upstream.status === 429 ? 429 : 502;
    return Response.json({ error: "Speech service failed" }, { status });
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": line.format === "pcm" ? "audio/pcm" : "audio/mpeg",
      "Cache-Control": "no-store",
    },
  });
}
