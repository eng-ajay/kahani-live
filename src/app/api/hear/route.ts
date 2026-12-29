import { isTooMany } from "@/lib/limit";
import { LANGUAGES, transcribe, type Language } from "@/lib/sarvam";

const MAX_AUDIO_BYTES = 4_000_000;

/** For the Voice Lab: a line that Bulbul said in, the words Saaras heard out. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const language = form?.get("language") as Language;
  if (!(audio instanceof Blob) || audio.size > MAX_AUDIO_BYTES)
    return Response.json(
      { error: "audio must be a file under 4 MB" },
      { status: 400 },
    );
  if (!LANGUAGES.includes(language))
    return Response.json(
      { error: `language must be one of: ${LANGUAGES.join(", ")}` },
      { status: 400 },
    );

  if (isTooMany(request, "hear", 60, 10))
    return Response.json({ error: "Too many lines" }, { status: 429 });

  try {
    return Response.json({
      text: await transcribe(audio, language, request.signal, "transcribe"),
    });
  } catch (error) {
    if (!request.signal.aborted) console.error("Saaras failed:", error);
    return Response.json({ error: "Saaras failed" }, { status: 502 });
  }
}
