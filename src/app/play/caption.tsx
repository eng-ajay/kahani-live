import { CAST, LANGUAGE_NAMES } from "@/lib/story";
import type { Language } from "@/lib/sarvam";
import { COLOUR, spoken, type Entry } from "./script";
import { Subtitle } from "./subtitle";

/**
 * The newest line, over the picture as in a film. The script holds the same
 * line for a screen reader, so this one is only for the eyes.
 */
export function Caption({
  entry,
  subtitles,
  speaking,
}: {
  entry: Entry;
  subtitles: Language | "off";
  /** Someone says it right now. */
  speaking: boolean;
}) {
  if ("now" in entry)
    return (
      <p key={entry.id} aria-hidden className="caption arrive">
        Now in <strong>{LANGUAGE_NAMES[entry.now]}</strong>
      </p>
    );
  const [who, colour, text] =
    "you" in entry
      ? ["You", "var(--color-board)", entry.you]
      : "note" in entry
        ? ["Your note", "var(--color-board)", entry.note]
        : "savita" in entry
          ? ["Savita", COLOUR.savita, entry.savita]
          : [
              CAST[entry.character].name,
              COLOUR[entry.character],
              spoken(entry.text),
            ];
  return (
    <div
      key={entry.id}
      aria-hidden
      data-speaking={speaking || undefined}
      className="caption arrive"
    >
      <p className="font-semibold" style={{ color: colour }}>
        {who}
      </p>
      <p className="text-xl leading-snug text-balance lg:text-2xl lg:leading-snug">
        {text}
      </p>
      {"character" in entry &&
        subtitles !== "off" &&
        subtitles !== entry.language && (
          <Subtitle line={entry} spoken={entry.language} language={subtitles} />
        )}
    </div>
  );
}
