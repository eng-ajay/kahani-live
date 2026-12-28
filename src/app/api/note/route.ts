import { dictate, LANGUAGES, type Language } from "@/lib/sarvam";

const MAX_AUDIO_BYTES = 4_000_000;
const NAMES = [
  { word: "Chotu", sounds_like: ["Sottu"] },
  { word: "Meera" },
  { word: "Rao" },
  { word: "Andheri" },
  { word: "Dadar" },
  { word: "Virar" },
];

/** The detective's spoken note in, clean text out. */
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

  try {
    return Response.json({
      text: await dictate(audio, language, NAMES, request.signal),
    });
  } catch (error) {
    if (!request.signal.aborted) console.error("Dictate failed:", error);
    return Response.json({ error: "Dictate failed" }, { status: 502 });
  }
}
