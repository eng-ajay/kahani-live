import { LANGUAGES, translate, type Language } from "@/lib/sarvam";

const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.includes(value as Language);

/** One subtitle in, the same subtitle in another language out. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const { text, from, to } = body ?? {};
  if (typeof text !== "string" || !text.trim() || text.length > 500)
    return Response.json(
      { error: "text must be 1 to 500 characters" },
      { status: 400 },
    );
  if (!isLanguage(from) || !isLanguage(to) || from === to)
    return Response.json(
      { error: "from and to must be two different languages" },
      { status: 400 },
    );

  try {
    return Response.json({
      text: await translate(text, from, to, request.signal),
    });
  } catch (error) {
    if (!request.signal.aborted) console.error("Translate failed:", error);
    return Response.json({ error: "Translate failed" }, { status: 502 });
  }
}
