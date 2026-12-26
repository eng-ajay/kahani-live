"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Language } from "@/lib/sarvam";
import {
  CAST,
  CHARACTERS,
  CLUES,
  CLUE_TEXT,
  LANGUAGE_NAMES,
  MAX_QUESTIONS,
  STATIONS,
  voiceFor,
  type Character,
  type Clue,
  type Ending,
  type Line,
  type Suspect,
  type TurnRequest,
  type TurnResponse,
} from "@/lib/story";
import { useRecorder } from "./use-recorder";

type Entry = { id: number; you: string } | ({ id: number } & Line);
type Phase = "intro" | "thinking" | "speaking" | "listening" | "yours" | "over";

const COLOUR: Record<Character, string> = {
  rao: "var(--color-rao)",
  meera: "var(--color-meera)",
  chotu: "var(--color-chotu)",
};

const ENDINGS: Record<Ending, { title: string; detail: string }> = {
  solved: {
    title: "Case solved",
    detail: "You had the proof, and Meera confessed. The bag is back.",
  },
  no_proof: {
    title: "The thief walked free",
    detail: "You named the right person without enough proof. Find two clues.",
  },
  wrong_person: {
    title: "The wrong arrest",
    detail: "An innocent person took the blame. The thief is still out there.",
  },
  last_stop: {
    title: "Last stop, Virar",
    detail: "You ran out of stations before you named the thief.",
  },
};

// A silent clip. Playing it on the first tap lets the page play sound later.
const SILENCE =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

const spoken = (text: string) =>
  text.replace(/\[[A-Z]+\]/g, "").replace(/ {2,}/g, " ").trim();

const newStory = (): Pick<TurnRequest, "history" | "clues" | "asked"> => ({
  history: [],
  clues: [],
  asked: 0,
});

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchVoice(line: Line, language: Language, signal: AbortSignal) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: line.text,
        emotion: line.emotion,
        speaker: voiceFor(line.character, language),
        language,
      }),
      signal,
    });
    if (response.ok) return response.blob();
    // Bulbul allows a few requests at once, so a busy moment passes quickly.
    if (response.status !== 429 || attempt === 4)
      throw new Error(`Voice failed: ${response.status}`);
    await pause(attempt * 800);
  }
}

export function Player() {
  const [language, setLanguage] = useState<Language>("hi-IN");
  const [phase, setPhase] = useState<Phase>("intro");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [clues, setClues] = useState<Clue[]>([]);
  const [asked, setAsked] = useState(0);
  const [speaker, setSpeaker] = useState<Character | null>(null);
  const [suspect, setSuspect] = useState<Suspect | null>(null);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [subtitles, setSubtitles] = useState(true);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState("");

  const audio = useRef<HTMLAudioElement | null>(null);
  const run = useRef<AbortController | null>(null);
  const playing = useRef<Promise<void>>(Promise.resolve());
  // What the next turn sends. Ahead of the screen, which waits for each voice.
  const story = useRef(newStory());
  const nextId = useRef(0);
  const script = useRef<HTMLOListElement>(null);
  const recorder = useRecorder((clip) => {
    if (clip) void takeTurn({ type: "say" }, clip);
    else {
      setPhase("yours");
      setNotice("I could not hear you. Move closer to the mic and try again.");
    }
  });

  useEffect(() => {
    script.current?.scrollTo({ top: script.current.scrollHeight });
  }, [entries, phase, suspect, ending]);

  useEffect(
    () => () => {
      run.current?.abort();
      audio.current?.pause();
    },
    [],
  );

  function addEntry(entry: { you: string } | Line) {
    const id = nextId.current++;
    setEntries((before) => [...before, { id, ...entry }]);
  }

  /** Plays one clip. Resolves when it ends, fails to play or is cut off. */
  function playClip(clip: Blob, signal: AbortSignal) {
    const element = audio.current!;
    const url = URL.createObjectURL(clip);
    return new Promise<void>((resolve) => {
      const done = () => {
        element.onended = element.onerror = null;
        element.pause();
        URL.revokeObjectURL(url);
        resolve();
      };
      element.onended = element.onerror = done;
      signal.addEventListener("abort", done, { once: true });
      element.src = url;
      element.play().catch(done);
    });
  }

  async function perform(lines: Line[], signal: AbortSignal) {
    // Fetch every voice now, so there is no gap between lines.
    const clips = lines.map((line) =>
      fetchVoice(line, language, signal).catch(() => null),
    );
    for (const [index, line] of lines.entries()) {
      const clip = await clips[index];
      addEntry(line);
      // When the player interrupts, the rest is shown but not spoken.
      if (signal.aborted) continue;
      setPhase("speaking");
      setSpeaker(line.character);
      if (clip) await playClip(clip, signal);
      else setNotice("A voice did not load, so read that line instead.");
    }
  }

  async function takeTurn(action: TurnRequest["action"], clip?: Blob) {
    run.current?.abort();
    const controller = new AbortController();
    run.current = controller;
    const { signal } = controller;
    await playing.current; // Lets cut-off lines reach the screen first.
    setNotice("");
    setSuspect(null);
    setPhase("thinking");
    if (action.type === "say" && action.text) addEntry({ you: action.text });

    const form = new FormData();
    const turn: TurnRequest = { language, ...story.current, action };
    form.set("turn", JSON.stringify(turn));
    if (clip) form.set("audio", clip);

    let reply: TurnResponse;
    try {
      const response = await fetch("/api/turn", {
        method: "POST",
        body: form,
        signal,
      });
      if (!response.ok) throw new Error(`Turn failed: ${response.status}`);
      reply = await response.json();
    } catch {
      if (signal.aborted) return;
      setPhase(action.type === "start" ? "intro" : "yours");
      setNotice("The story service did not answer. Try again.");
      return;
    }

    if (action.type === "say") {
      if (!reply.heard) {
        setPhase("yours");
        setNotice("I could not catch that. Say it once more.");
        return;
      }
      if (clip) addEntry({ you: reply.heard });
      story.current.history.push({ who: "you", text: reply.heard });
      story.current.asked = Math.min(story.current.asked + 1, MAX_QUESTIONS);
      setAsked(story.current.asked);
    }
    story.current.history.push(
      ...reply.lines.map(({ character, text }) => ({ who: character, text })),
    );
    story.current.clues = [
      ...new Set([...story.current.clues, ...reply.clues]),
    ];
    const found = story.current.clues;
    setEnding(reply.ending);

    playing.current = perform(reply.lines, signal);
    await playing.current;
    setClues(found);
    if (signal.aborted) return;

    setSpeaker(null);
    setSuspect(reply.accuses);
    setPhase(reply.ending ? "over" : "yours");
  }

  function begin() {
    audio.current ??= new Audio();
    audio.current.src = SILENCE;
    audio.current.play().catch(() => {});
    story.current = newStory();
    setEntries([]);
    setClues([]);
    setAsked(0);
    setEnding(null);
    void takeTurn({ type: "start" });
  }

  async function toggleMic() {
    if (phase === "listening") return recorder.stop();
    run.current?.abort();
    setSpeaker(null);
    setNotice("");
    setPhase("listening");
    try {
      await recorder.start();
    } catch {
      setPhase("yours");
      setNotice("The mic is blocked. Allow it in your browser, or type below.");
    }
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    void takeTurn({ type: "say", text });
  }

  if (phase === "intro" || (phase === "thinking" && entries.length === 0))
    return (
      <Intro
        language={language}
        onLanguage={setLanguage}
        onBegin={begin}
        loading={phase === "thinking"}
        notice={notice}
      />
    );

  // An ending always plays to its last line.
  const canTalk = phase === "yours" || (phase === "speaking" && !ending);
  return (
    <main className="mx-auto flex h-dvh w-full max-w-5xl flex-col">
      <Route asked={asked} />
      <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[17rem_minmax(0,1fr)] md:grid-rows-1">
        <aside className="flex flex-col gap-4 px-4 pt-3 md:gap-8 md:pt-6">
          <Cast speaker={speaker} />
          <ClueBoard clues={clues} />
        </aside>

        <section className="flex min-h-0 flex-col px-4 md:border-l md:border-rail md:px-8">
          <div className="flex items-center justify-end pt-3">
            {language !== "en-IN" && (
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-dim">
                <input
                  type="checkbox"
                  className="size-4 accent-board"
                  checked={subtitles}
                  onChange={(event) => setSubtitles(event.target.checked)}
                />
                English subtitles
              </label>
            )}
          </div>
          <ol
            ref={script}
            aria-live="polite"
            aria-label="Script"
            className="relative flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-4"
          >
            {entries.map((entry) => (
              <ScriptLine
                key={entry.id}
                entry={entry}
                subtitle={subtitles && language !== "en-IN"}
              />
            ))}
          </ol>

          <div className="border-t border-rail py-4">
            {notice && (
              <p role="status" className="mb-3 text-sm text-alarm">
                {notice}
              </p>
            )}
            {phase === "over" && ending ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-board text-2xl font-bold text-board">
                    {ENDINGS[ending].title}
                  </h2>
                  <p className="text-dim">{ENDINGS[ending].detail}</p>
                </div>
                <BoardButton onClick={() => setPhase("intro")}>
                  Play again
                </BoardButton>
              </div>
            ) : suspect && phase === "yours" ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-lg">
                  Arrest {CAST[suspect].name}? This ends the story.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setSuspect(null)}
                    className="min-h-12 rounded-md border border-rail px-5 hover:border-dim"
                  >
                    Not yet
                  </button>
                  <BoardButton
                    onClick={() => takeTurn({ type: "accuse", suspect })}
                  >
                    Arrest
                  </BoardButton>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  onClick={toggleMic}
                  disabled={!canTalk && phase !== "listening"}
                  className="relative min-h-14 shrink-0 overflow-hidden rounded-md bg-board px-6 font-board text-xl font-bold text-ink disabled:bg-seat disabled:text-dim sm:w-60"
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 origin-left bg-alarm"
                    style={{ transform: `scaleX(${recorder.level})` }}
                  />
                  <span className="relative">
                    {phase === "listening"
                      ? "Tap to send"
                      : phase === "thinking"
                        ? "They heard you…"
                        : phase === "speaking"
                          ? ending
                            ? "The end"
                            : "Interrupt"
                          : "Tap to speak"}
                  </span>
                </button>
                <form onSubmit={send} className="flex min-w-0 flex-1 gap-2">
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    maxLength={300}
                    aria-label="Type your question"
                    placeholder="Or type your question"
                    className="min-h-14 min-w-0 flex-1 rounded-md border border-rail bg-seat px-4 placeholder:text-dim"
                  />
                  <button
                    disabled={!canTalk || !draft.trim()}
                    className="min-h-14 rounded-md border border-rail px-5 disabled:text-dim"
                  >
                    Ask
                  </button>
                </form>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function BoardButton(props: React.ComponentProps<"button">) {
  return (
    <button
      {...props}
      className="min-h-12 rounded-md bg-board px-6 font-board text-lg font-bold text-ink hover:brightness-110 disabled:opacity-60"
    />
  );
}

function Intro(props: {
  language: Language;
  onLanguage: (language: Language) => void;
  onBegin: () => void;
  loading: boolean;
  notice: string;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-4 py-10">
      <div className="rounded-md bg-board px-6 py-5 text-ink sm:px-8">
        <p className="font-board text-lg font-semibold">कहानी Live</p>
        <h1 className="font-board text-4xl leading-tight font-extrabold text-balance sm:text-6xl sm:leading-none">
          The last local to Virar
        </h1>
      </div>
      <p className="max-w-xl text-lg leading-relaxed">
        A red bag has vanished on the last train of the night. You are the
        detective, and Inspector Rao is with you. Question Meera and Chotu out
        loud, and name the thief before the train reaches Virar.
      </p>
      <fieldset disabled={props.loading}>
        <legend className="mb-3 text-dim">Which language will you speak?</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
            <label
              key={code}
              className="flex min-h-11 cursor-pointer items-center rounded-md border border-rail px-4 has-checked:border-board has-checked:text-board has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-board"
            >
              <input
                type="radio"
                name="language"
                className="sr-only"
                checked={props.language === code}
                onChange={() => props.onLanguage(code as Language)}
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <BoardButton onClick={props.onBegin} disabled={props.loading}>
          {props.loading ? "Boarding…" : "Board the train"}
        </BoardButton>
        <Link
          href="/"
          className="flex min-h-12 items-center text-dim underline underline-offset-4 hover:text-lamp"
        >
          Listen to a scene
        </Link>
        <p className="text-sm text-dim">
          All voices are AI, made with Sarvam Bulbul.
        </p>
      </div>
      {props.notice && (
        <p role="status" className="text-alarm">
          {props.notice}
        </p>
      )}
    </main>
  );
}

/** The route line is the timer: every question moves the train one stop. */
function Route({ asked }: { asked: number }) {
  const left = MAX_QUESTIONS - asked;
  return (
    <header className="px-4 pt-4">
      <div className="flex items-baseline justify-between gap-4">
        <p className="rounded-sm bg-board px-3 font-board text-xl font-bold text-ink">
          {STATIONS[asked]}
        </p>
        <p className="text-sm text-dim">
          {left === 0
            ? "Last stop"
            : `${left} ${left === 1 ? "stop" : "stops"} to Virar`}
        </p>
      </div>
      <ol aria-hidden className="mt-3 flex items-center">
        {STATIONS.map((station, index) => (
          <li
            key={station}
            className={`flex items-center ${index > 0 ? "flex-1" : ""}`}
          >
            {index > 0 && (
              <span
                className={`h-0.5 flex-1 ${index <= asked ? "bg-board" : "bg-rail"}`}
              />
            )}
            <span
              className={`size-2.5 rounded-full ${index <= asked ? "bg-board" : "bg-rail"}`}
            />
          </li>
        ))}
      </ol>
    </header>
  );
}

function Cast({ speaker }: { speaker: Character | null }) {
  return (
    <ul className="grid grid-cols-3 gap-2 md:grid-cols-1 md:gap-3">
      {CHARACTERS.map((id) => (
        <li
          key={id}
          aria-current={speaker === id || undefined}
          className={`flex flex-col gap-1 rounded-md px-3 py-2 transition-colors md:flex-row md:items-center md:gap-3 ${speaker === id ? "bg-seat" : ""}`}
        >
          <span
            aria-hidden
            className={`grid size-9 shrink-0 place-items-center rounded-full font-board text-lg font-bold text-ink md:size-11 ${speaker === id ? "animate-pulse" : ""}`}
            style={{ background: COLOUR[id] }}
          >
            {CAST[id].name.split(" ").at(-1)![0]}
          </span>
          <span className="min-w-0">
            <span className="block text-sm leading-tight font-semibold md:text-base">
              {CAST[id].name}
            </span>
            <span className="hidden text-sm text-dim md:block">
              {CAST[id].role}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function ClueBoard({ clues }: { clues: Clue[] }) {
  return (
    <section aria-label="Clues" className="md:px-3">
      <h2 className="text-sm text-dim">
        Clues {clues.length} of {CLUES.length}
      </h2>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 md:mt-3 md:flex-col md:gap-4">
        {clues.map((clue) => (
          <li key={clue}>
            <span className="font-semibold text-board">
              {CLUE_TEXT[clue].title}
            </span>
            <span className="hidden text-sm text-dim md:block">
              {CLUE_TEXT[clue].detail}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ScriptLine({ entry, subtitle }: { entry: Entry; subtitle: boolean }) {
  if ("you" in entry)
    return (
      <li className="ml-auto max-w-[85%] rounded-md bg-seat px-4 py-2 text-lg">
        <span className="sr-only">You: </span>
        {entry.you}
      </li>
    );
  return (
    <li className="max-w-[62ch]">
      <p className="text-sm" style={{ color: COLOUR[entry.character] }}>
        {CAST[entry.character].name}
        <span className="text-dim"> · {entry.emotion}</span>
      </p>
      <p className="text-lg leading-relaxed">{spoken(entry.text)}</p>
      {subtitle && <p className="text-dim">{entry.english}</p>}
    </li>
  );
}
