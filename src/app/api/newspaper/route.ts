import { isTooMany } from "@/lib/limit";
import { writeNewspaper, type CaseNotes } from "@/lib/newsroom";

export const maxDuration = 60;

const isShort = (value: unknown, max: number) =>
  typeof value === "string" && value.length <= max;

function isCaseNotes(body: unknown): body is CaseNotes {
  const { language, outcome, stops, clues, lines } = (body ??
    {}) as Partial<CaseNotes>;
  return (
    isShort(language, 40) &&
    isShort(outcome, 200) &&
    Number.isInteger(stops) &&
    Array.isArray(clues) &&
    clues.length <= 10 &&
    clues.every((clue) => isShort(clue, 200)) &&
    Array.isArray(lines) &&
    lines.length <= 100 &&
    lines.every((line) => isShort(line?.who, 40) && isShort(line.text, 500))
  );
}

/** A finished game in, tomorrow's front page out. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isCaseNotes(body))
    return Response.json({ error: "Not a finished game" }, { status: 400 });

  if (isTooMany(request, "newspaper", 10, 10))
    return Response.json({ error: "Too many papers" }, { status: 429 });

  try {
    return Response.json(
      await writeNewspaper(
        body,
        AbortSignal.any([request.signal, AbortSignal.timeout(55_000)]),
      ),
    );
  } catch (error) {
    if (!request.signal.aborted) console.error("Newspaper failed:", error);
    return Response.json({ error: "Newspaper failed" }, { status: 502 });
  }
}
