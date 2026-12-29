import Image from "next/image";
import type { Person } from "@/components/figures";
import { Icon } from "@/components/icons";
import type { Language } from "@/lib/sarvam";
import { CAST, LANGUAGE_NAMES, type Line } from "@/lib/story";
import { Subtitle } from "./subtitle";

export type Entry =
  | { id: number; you: string; savitaHears?: boolean; picture?: string }
  | { id: number; savita: string }
  | { id: number; note: string }
  /** From here on they speak this language. */
  | { id: number; now: Language }
  | ({ id: number; language: Language } & Line);

export const COLOUR: Record<Person, string> = {
  rao: "var(--color-rao)",
  meera: "var(--color-meera)",
  chotu: "var(--color-chotu)",
  savita: "var(--color-savita)",
};

export const spoken = (text: string) =>
  text
    .replace(/\[[A-Z]+\]/g, "")
    .replace(/ {2,}/g, " ")
    .trim();

export function Portrait({ of }: { of: Exclude<Person, "savita"> }) {
  return (
    <Image
      src={`/scene/face-${of}.webp`}
      alt=""
      width={240}
      height={240}
      unoptimized
      className="size-12 shrink-0 rounded-md object-cover outline-1 -outline-offset-1 outline-white/15 lg:size-14"
    />
  );
}

export function ScriptLine({
  entry,
  subtitles,
  current,
}: {
  entry: Entry;
  subtitles: Language | "off";
  /** Someone says this line right now. */
  current: boolean;
}) {
  if ("now" in entry)
    return (
      <li className="arrive flex items-center gap-3 text-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        <span>
          Now in{" "}
          <strong className="font-semibold text-ink">
            {LANGUAGE_NAMES[entry.now]}
          </strong>
        </span>
      </li>
    );
  if ("you" in entry)
    return (
      <li className="arrive ml-auto max-w-[85%] rounded-md bg-ink px-4 py-2 text-lg leading-snug text-paper">
        <span className="sr-only">You: </span>
        {entry.you}
        {entry.picture && (
          <Image
            src={entry.picture}
            alt=""
            width={720}
            height={480}
            unoptimized
            className="mt-2 mb-1 h-24 w-auto max-w-full rounded-sm bg-sheet object-contain lg:h-28"
          />
        )}
      </li>
    );
  if ("note" in entry)
    return (
      <li className="arrive ml-auto max-w-[85%] rounded-md bg-[#fff0c2] px-4 py-2 leading-snug text-print">
        <span className="block text-sm font-semibold">Your note</span>
        {entry.note}
      </li>
    );
  const who = "savita" in entry ? "savita" : entry.character;
  return (
    <li className="arrive flex max-w-[62ch] gap-3">
      {who === "savita" ? (
        <span className="grid size-12 shrink-0 place-items-center rounded-md bg-savita text-paper lg:size-14">
          <Icon name="phone" className="size-6" />
        </span>
      ) : (
        <Portrait of={who} />
      )}
      <div className="min-w-0">
        <p
          className="leading-tight font-semibold"
          style={{ color: COLOUR[who] }}
        >
          {"savita" in entry
            ? "Savita, control room"
            : CAST[entry.character].name}
          {"emotion" in entry && entry.emotion !== "calm" && (
            <span className="font-normal text-soft"> ({entry.emotion})</span>
          )}
        </p>
        <p
          className={`text-lg leading-snug lg:text-xl lg:leading-snug ${current ? "font-medium" : ""}`}
        >
          {"savita" in entry ? entry.savita : spoken(entry.text)}
        </p>
        {"character" in entry &&
          subtitles !== "off" &&
          subtitles !== entry.language && (
            <Subtitle
              line={entry}
              spoken={entry.language}
              language={subtitles}
            />
          )}
      </div>
    </li>
  );
}
