import Image from "next/image";
import { Figure, type Person } from "@/components/figures";
import type { Language } from "@/lib/sarvam";
import { CAST, type Line } from "@/lib/story";
import { Subtitle } from "./subtitle";

export type Entry =
  | { id: number; you: string; savitaHears?: boolean; picture?: string }
  | { id: number; savita: string }
  | { id: number; note: string }
  | ({ id: number } & Line);

const PEOPLE: Person[] = ["rao", "meera", "chotu", "savita"];
const COLOUR: Record<Person, string> = {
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

/** Each face is drawn once here, and every script line points to it. */
export function Faces() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        {PEOPLE.map((id) => (
          <g key={id} id={`face-${id}`}>
            <Figure id={id} mood={id === "chotu" ? "happy" : "calm"} />
          </g>
        ))}
      </defs>
    </svg>
  );
}

export function Portrait({ of }: { of: Person }) {
  return (
    <svg
      aria-hidden
      viewBox="50 14 220 250"
      className="h-12 w-[2.65rem] shrink-0 rounded-sm bg-leaf lg:h-14 lg:w-[3.1rem]"
    >
      <use href={`#face-${of}`} />
    </svg>
  );
}

export function ScriptLine({
  entry,
  spokenIn,
  subtitles,
  current,
}: {
  entry: Entry;
  spokenIn: Language;
  subtitles: Language | "off";
  /** Someone says this line right now. */
  current: boolean;
}) {
  if ("you" in entry)
    return (
      <li className="ml-auto max-w-[85%] rounded-md bg-ink px-4 py-2 text-lg leading-snug text-paper">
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
      <li className="ml-auto max-w-[85%] rounded-md border border-ink bg-[#fff0c2] px-4 py-2 leading-snug">
        <span className="block text-sm font-semibold">Your note</span>
        {entry.note}
      </li>
    );
  const who = "savita" in entry ? "savita" : entry.character;
  return (
    <li className="flex max-w-[62ch] gap-3">
      <Portrait of={who} />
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
          subtitles !== spokenIn && (
            <Subtitle line={entry} spoken={spokenIn} language={subtitles} />
          )}
      </div>
    </li>
  );
}
