"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import type { Mood } from "@/components/figures";
import { EMOTIONS, type Language } from "@/lib/sarvam";
import {
  CAST,
  CHARACTERS,
  LANGUAGE_NAMES,
  voiceFor,
  type Character,
} from "@/lib/story";
import { LINES } from "./lines";

const RATE = 24_000;
const MOODS: Mood[] = [
  "calm",
  ...EMOTIONS.filter((emotion) => emotion !== "lust"),
];

type Result = {
  id: number;
  who: Character;
  language: Language;
  mood: Mood;
  /** Milliseconds until the first sound arrives. */
  first: number;
  seconds: number;
  /** What Saaras wrote down. Undefined while it listens, null when it failed. */
  heard?: string | null;
  match?: number;
};

/** Raw samples from Bulbul with a WAV header, to play and to send to Saaras. */
function toWav(samples: Uint8Array<ArrayBuffer>): Blob {
  const header = new DataView(new ArrayBuffer(44));
  const text = (at: number, value: string) =>
    [...value].forEach((char, i) =>
      header.setUint8(at + i, char.charCodeAt(0)),
    );
  text(0, "RIFF");
  header.setUint32(4, 36 + samples.length, true);
  text(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, RATE, true);
  header.setUint32(28, RATE * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  text(36, "data");
  header.setUint32(40, samples.length, true);
  return new Blob([header, samples], { type: "audio/wav" });
}

/** How much of the line came back, 0 to 100. Spaces and marks do not count. */
function matchOf(said: string, heard: string): number {
  const [a, b] = [said, heard].map((text) => [
    ...text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, ""),
  ]);
  let row = b.map((_, i) => i + 1);
  a.forEach((letter, i) => {
    let corner = i;
    let left = i + 1;
    row = row.map((above, j) => {
      const cost = Math.min(
        above + 1,
        left + 1,
        corner + (letter === b[j] ? 0 : 1),
      );
      corner = above;
      left = cost;
      return cost;
    });
  });
  const wrong = b.length ? row[b.length - 1] : a.length;
  return Math.round(100 * Math.max(0, 1 - wrong / Math.max(1, a.length)));
}

export function VoiceLab() {
  const [who, setWho] = useState<Character>("rao");
  const [language, setLanguage] = useState<Language>("hi-IN");
  const [mood, setMood] = useState<Mood>("calm");
  /** Null means the test sentence for this character and language. */
  const [draft, setDraft] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const [results, setResults] = useState<Result[]>([]);
  const [notice, setNotice] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  const run = useRef<AbortController | null>(null);
  const nextId = useRef(0);
  const text = draft ?? LINES[language][who];

  // Next.js keeps a page the player leaves, and its sound would play on.
  useLayoutEffect(() => {
    const audio = player.current;
    return () => {
      run.current?.abort();
      audio?.pause();
      setState("idle");
    };
  }, []);

  async function speak() {
    run.current?.abort();
    const controller = new AbortController();
    run.current = controller;
    const { signal } = controller;
    setNotice("");
    setState("loading");
    const from = performance.now();
    let wav: Blob;
    let result: Result;
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          speaker: voiceFor(who, language),
          language,
          emotion: mood === "calm" ? undefined : mood,
          format: "pcm",
        }),
        signal,
      });
      if (!response.ok || !response.body)
        throw new Error(`Voice failed: ${response.status}`);
      const reader = response.body.getReader();
      const parts: Uint8Array<ArrayBuffer>[] = [];
      let first = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        first ||= performance.now() - from;
        parts.push(value);
      }
      const samples = new Uint8Array(await new Blob(parts).arrayBuffer());
      wav = toWav(samples);
      result = {
        id: nextId.current++,
        who,
        language,
        mood,
        first: Math.round(first),
        seconds: samples.length / RATE / 2,
      };
    } catch {
      if (signal.aborted) return;
      setState("idle");
      setNotice("The voice did not load. Try again.");
      return;
    }
    setResults((before) => [result, ...before].slice(0, 12));
    const audio = player.current!;
    URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(wav);
    audio.play().then(
      () => setState("playing"),
      () => setState("idle"),
    );

    let heard: string | null = null;
    try {
      const form = new FormData();
      form.set("audio", wav);
      form.set("language", language);
      const response = await fetch("/api/hear", {
        method: "POST",
        body: form,
        signal,
      });
      if (response.ok) heard = (await response.json()).text;
    } catch {
      // The row says that there is no answer.
    }
    setResults((before) =>
      before.map((row) =>
        row.id === result.id
          ? {
              ...row,
              heard,
              match: heard === null ? undefined : matchOf(text, heard),
            }
          : row,
      ),
    );
  }

  const select = "min-h-12 w-full hud-input px-3 text-lg";
  return (
    <>
      <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:gap-10">
        <fieldset className="grid grid-cols-3 gap-2 self-start md:gap-3">
          <legend className="mb-2 font-semibold">Character</legend>
          {CHARACTERS.map((id) => (
            <label
              key={id}
              className="flex cursor-pointer flex-col overflow-hidden rounded-md border border-line bg-sheet text-center hover:border-ink has-checked:border-board has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-board"
            >
              <input
                type="radio"
                name="character"
                className="peer sr-only"
                checked={who === id}
                onChange={() => {
                  setWho(id);
                  setDraft(null);
                }}
              />
              <span className="relative">
                <Image
                  src={`/scene/face-${id}.webp`}
                  alt=""
                  width={240}
                  height={240}
                  unoptimized
                  className="aspect-square w-full object-cover"
                />
                {state === "playing" && who === id && (
                  <span
                    aria-hidden
                    className="call-waves absolute right-2 bottom-2 rounded-sm bg-paper/80 px-1.5 text-board"
                  >
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </span>
              <span className="grow px-1 py-2 leading-tight font-medium peer-checked:bg-board peer-checked:text-paper">
                {CAST[id].name}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="font-semibold">
              Language
              <select
                value={language}
                onChange={(event) => {
                  setLanguage(event.target.value as Language);
                  setDraft(null);
                }}
                className={`names mt-2 font-normal ${select}`}
              >
                {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="font-semibold">
              Feeling
              <select
                value={mood}
                onChange={(event) => setMood(event.target.value as Mood)}
                className={`mt-2 font-normal ${select}`}
              >
                {MOODS.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="font-semibold">
            Line
            <textarea
              value={text}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={300}
              rows={3}
              lang={language}
              className="mt-2 block w-full hud-input p-3 text-xl leading-snug font-normal hover:border-ink"
            />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={speak}
              disabled={state === "loading" || !text.trim()}
              className="main-button min-h-12 px-6 text-lg font-semibold"
            >
              {state === "loading" ? "Asking Bulbul…" : "Say the line"}
            </button>
            <p className="text-soft">Voice: {voiceFor(who, language)}</p>
          </div>
          {notice && (
            <p role="status" className="font-medium text-flame">
              {notice}
            </p>
          )}
          <audio
            ref={player}
            onEnded={() => setState("idle")}
            onPause={() => setState("idle")}
          />
        </div>
      </div>

      <section aria-label="Results" className="mt-12">
        <h2 className="font-display text-3xl">Results</h2>
        {results.length === 0 ? (
          <p className="mt-2 text-soft">
            Say a line, and its numbers appear here.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left tabular-nums">
              <thead>
                <tr className="border-b border-ink">
                  {[
                    "Voice",
                    "First sound",
                    "Length",
                    "Saaras heard",
                    "Match",
                  ].map((title) => (
                    <th
                      key={title}
                      scope="col"
                      className="py-2 pr-4 font-semibold last:pr-0 last:text-right"
                    >
                      {title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((row) => (
                  <tr key={row.id} className="border-b border-line align-top">
                    <td className="py-3 pr-4">
                      {CAST[row.who].name}, {LANGUAGE_NAMES[row.language]}
                      <span className="block text-sm text-soft">
                        {row.mood}
                      </span>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {row.first} ms
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {row.seconds.toFixed(1)} s
                    </td>
                    <td lang={row.language} className="py-3 pr-4">
                      {row.heard === undefined
                        ? "Listening…"
                        : (row.heard ?? "Saaras did not answer")}
                    </td>
                    <td className="py-3 text-right font-semibold">
                      {row.match === undefined ? "" : `${row.match}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
