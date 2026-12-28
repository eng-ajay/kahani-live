"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Language } from "@/lib/sarvam";
import {
  CAST,
  CHARACTERS,
  CLUES,
  CLUE_TEXT,
  LANGUAGE_NAMES,
  MAX_PAPER_BYTES,
  MAX_QUESTIONS,
  STATIONS,
  type Character,
  type Clue,
  type Ending,
  type Line,
  type Newspaper,
  type Suspect,
  type TurnRequest,
  type TurnResponse,
} from "@/lib/story";
import { callControlRoom, MicError } from "./control-room";
import { FrontPage } from "./front-page";
import { shrinkPhoto } from "./photo";
import { Subtitle } from "./subtitle";
import { Trailer } from "./trailer";
import { useMic, type MicMode } from "./use-mic";
import { VOICE_RATE, Voice } from "./voice";

type Entry =
  | { id: number; you: string; savitaHears?: boolean }
  | { id: number; savita: string }
  | ({ id: number } & Line);
type Phase =
  | "intro"
  | "thinking"
  | "speaking"
  | "listening"
  | "yours"
  /** On a call with the control room. */
  | "call"
  | "over";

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

/** A reply never comes sooner than this, so a breath does not end a question. */
const REPLY_HOLD_MS = 700;
/** Extra quiet before a note is saved. */
const NOTE_PAUSE_MS = 900;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const spoken = (text: string) =>
  text
    .replace(/\[[A-Z]+\]/g, "")
    .replace(/ {2,}/g, " ")
    .trim();

const newStory = (): Pick<TurnRequest, "history" | "clues" | "asked"> => ({
  history: [],
  clues: [],
  asked: 0,
});

export function Player() {
  const [language, setLanguage] = useState<Language>("hi-IN");
  const [phase, setPhase] = useState<Phase>("intro");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [clues, setClues] = useState<Clue[]>([]);
  const [asked, setAsked] = useState(0);
  const [speaker, setSpeaker] = useState<Character | null>(null);
  const [suspect, setSuspect] = useState<Suspect | null>(null);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [subtitles, setSubtitles] = useState<Language | "off">("en-IN");
  const [notes, setNotes] = useState<string[]>([]);
  /** The next thing the player says goes into the notebook. */
  const [noting, setNoting] = useState(false);
  const [newspaper, setNewspaper] = useState<Newspaper | "writing" | null>(
    null,
  );
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState("");
  // While a spoken turn is thinking, the player can still go on talking.
  const [bySpeech, setBySpeech] = useState(false);

  const audio = useRef<AudioContext | null>(null);
  const run = useRef<AbortController | null>(null);
  const playing = useRef<Promise<void>>(Promise.resolve());
  // What the next turn sends. Ahead of the screen, which waits for each voice.
  const story = useRef(newStory());
  const nextId = useRef(0);
  const script = useRef<HTMLOListElement>(null);
  const papers = useRef<HTMLInputElement>(null);
  const frontPage = useRef<HTMLDivElement>(null);
  /** The mic was off before this note, so it goes off again after it. */
  const micForNote = useRef(false);

  const deaf =
    phase === "intro" ||
    phase === "over" ||
    phase === "call" ||
    ending !== null ||
    (phase === "thinking" && !bySpeech);
  const micMode: MicMode = deaf
    ? "off"
    : phase === "speaking"
      ? "strict"
      : "open";
  const mic = useMic(micMode, {
    onStart: () => {
      run.current?.abort(); // Characters stop when the player talks over them.
      setSpeaker(null);
      setNotice("");
      setPhase("listening");
    },
    onStop: (clip) =>
      void (noting
        ? writeNote(clip)
        : takeTurn(
            { type: "say", confirming: suspect ?? undefined },
            { audio: clip },
          )),
  });

  useEffect(() => {
    script.current?.scrollTo({ top: script.current.scrollHeight });
  }, [entries, phase, suspect, ending]);

  useEffect(() => {
    frontPage.current?.scrollIntoView({ block: "start" });
  }, [newspaper, phase]);

  // Next.js hides this page when the player leaves it, and keeps its state. The
  // game stops here, also a call with Savita, and starts fresh the next time.
  useLayoutEffect(
    () => () => {
      run.current?.abort();
      void audio.current?.close();
      audio.current = null;
      micForNote.current = false;
      setPhase("intro");
      setNotice("");
    },
    [],
  );

  function addEntry(entry: { you: string } | Line) {
    const id = nextId.current++;
    setEntries((before) => [...before, { id, ...entry }]);
  }

  async function perform(lines: Line[], signal: AbortSignal) {
    // Load every voice now, so there is no gap between lines.
    const voices = lines.map((line) => new Voice(line, language, signal));
    for (const [index, line] of lines.entries()) {
      const loaded = await voices[index].ready;
      addEntry(line);
      // When the player interrupts, the rest is shown but not spoken.
      if (signal.aborted) continue;
      setPhase("speaking");
      setSpeaker(line.character);
      if (loaded) await voices[index].play(audio.current!, signal);
      else setNotice("A voice did not load, so read that line instead.");
    }
  }

  async function takeTurn(
    action: TurnRequest["action"],
    { audio: clip, paper }: { audio?: Blob; paper?: File } = {},
  ) {
    run.current?.abort();
    const controller = new AbortController();
    run.current = controller;
    const { signal } = controller;
    await playing.current; // Lets cut-off lines reach the screen first.
    setNotice("");
    setBySpeech(clip !== undefined);
    setPhase("thinking");
    if (action.type === "say" && action.text) addEntry({ you: action.text });

    const form = new FormData();
    const turn: TurnRequest = { language, ...story.current, action };
    form.set("turn", JSON.stringify(turn));
    if (clip) form.set("audio", clip);
    if (paper) form.set("paper", paper);

    let reply: TurnResponse;
    const hold = clip && wait(REPLY_HOLD_MS);
    try {
      const response = await fetch("/api/turn", {
        method: "POST",
        body: form,
        signal,
      });
      if (!response.ok) throw new Error(`Turn failed: ${response.status}`);
      reply = await response.json();
      await hold;
    } catch {
      if (signal.aborted) return;
      mic.clear();
      setPhase(action.type === "start" ? "intro" : "yours");
      setNotice("The story service did not answer. Try again.");
      return;
    }

    if (signal.aborted) return;
    mic.clear();

    if (action.type === "say") {
      if (!reply.heard) {
        setPhase("yours");
        setNotice(
          paper
            ? "There were no words to read on that paper. Try a clearer photo."
            : "I could not catch that. Say it once more.",
        );
        return;
      }
      if (clip || paper) addEntry({ you: reply.heard });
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
    setSuspect(reply.accuses);
    if (reply.ending) void readNewspaper(reply.ending, signal);

    playing.current = perform(reply.lines, signal);
    await playing.current;
    setClues(found);
    if (signal.aborted) return;

    setSpeaker(null);
    if (reply.ending) mic.close();
    setPhase(reply.ending ? "over" : "yours");
  }

  function begin() {
    // Browsers allow sound and the mic only after a tap, so both start here.
    audio.current ??= new AudioContext({ sampleRate: VOICE_RATE });
    void audio.current.resume();
    void openMic();
    story.current = newStory();
    setEntries([]);
    setClues([]);
    setAsked(0);
    setEnding(null);
    setSuspect(null);
    setNotes([]);
    setNoting(false);
    micForNote.current = false;
    setNewspaper(null);
    void takeTurn({ type: "start" });
  }

  /** The reporter starts while the ending still plays, so the wait is short. */
  async function readNewspaper(ending: Ending, signal: AbortSignal) {
    setNewspaper("writing");
    try {
      const response = await fetch("/api/newspaper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: LANGUAGE_NAMES[language],
          outcome: `${ENDINGS[ending].title}. ${ENDINGS[ending].detail}`,
          stops: story.current.asked,
          clues: story.current.clues.map((clue) => CLUE_TEXT[clue].detail),
          lines: story.current.history.map(({ who, text }) => ({
            who: who === "you" ? "Detective" : CAST[who].name,
            text: spoken(text),
          })),
        }),
        signal,
      });
      if (!response.ok) throw new Error(`Newspaper: ${response.status}`);
      setNewspaper(await response.json());
    } catch {
      if (signal.aborted) return;
      setNewspaper(null);
      setNotice("The morning paper did not arrive this time.");
    }
  }

  /** Stops the characters, so the player can do something else. */
  function pauseStory() {
    run.current?.abort();
    endNote();
    setSpeaker(null);
    setNotice("");
    setPhase("yours");
  }

  function startNote() {
    const wasOff = micForNote.current || !mic.on;
    pauseStory();
    micForNote.current = wasOff;
    setNoting(true);
    void openMic();
  }

  function endNote() {
    setNoting(false);
    if (micForNote.current) mic.close();
    micForNote.current = false;
  }

  async function writeNote(clip: Blob) {
    // A player who pauses and goes on aborts this, and the next clip has it all.
    const controller = new AbortController();
    run.current = controller;
    const { signal } = controller;
    setBySpeech(true); // Keeps the mic on, for a player who goes on talking.
    setPhase("thinking");
    // People stop to think in the middle of a note.
    await wait(NOTE_PAUSE_MS);
    if (signal.aborted) return;
    const form = new FormData();
    form.set("audio", clip);
    form.set("language", language);
    try {
      const response = await fetch("/api/note", {
        method: "POST",
        body: form,
        signal,
      });
      if (!response.ok) throw new Error(`Note failed: ${response.status}`);
      const { text } = await response.json();
      if (signal.aborted) return;
      if (text) setNotes((notes) => [...notes, text]);
      else setNotice("I could not catch that note. Try once more.");
    } catch {
      if (signal.aborted) return;
      setNotice("The note was not saved. Try once more.");
    }
    mic.clear();
    endNote();
    setPhase("yours");
  }

  async function showPaper(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // So that the same file can be picked again.
    if (!file || ending) return; // The story can end while they pick a file.
    pauseStory();
    try {
      const paper = await shrinkPhoto(file);
      if (!audio.current) return; // The player left the game.
      if (paper.size > MAX_PAPER_BYTES)
        setNotice("That file is too large. Choose one under 4 MB.");
      else void takeTurn({ type: "say" }, { paper });
    } catch {
      setNotice("That file did not open. Try a photo or a PDF.");
    }
  }

  async function phoneControlRoom() {
    const micWasOn = mic.on && !micForNote.current;
    pauseStory();
    mic.close(); // Savita listens with her own mic.
    const controller = new AbortController();
    run.current = controller;
    setPhase("call");
    let problem = "";
    try {
      await callControlRoom(language, controller.signal, (who, text) =>
        setEntries((before) => {
          const last = before.at(-1);
          // The player's words so far come first, then the same words with more added.
          const goesOn =
            who === "you" && last && "you" in last && last.savitaHears;
          return [
            ...(goesOn && text.startsWith(last.you.replace(/[.?!।]$/, ""))
              ? before.slice(0, -1)
              : before),
            who === "you"
              ? { id: nextId.current++, you: text, savitaHears: true }
              : { id: nextId.current++, savita: text },
          ];
        }),
      );
    } catch (error) {
      problem =
        error instanceof MicError
          ? "Savita needs your mic. Allow it in your browser, then call again."
          : "The control room did not answer. Try again in a while.";
    }
    if (!audio.current) return; // The player left the game.
    setNotice(problem);
    setPhase("yours");
    if (micWasOn) void openMic();
  }

  async function openMic() {
    try {
      await mic.open();
    } catch {
      setNotice("The mic is blocked. Allow it in your browser, or type below.");
    }
  }

  function mute() {
    mic.close();
    if (phase === "listening") setPhase("yours");
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    endNote();
    void takeTurn({ type: "say", text, confirming: suspect ?? undefined });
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
  // An accusation waits for a yes, so nothing else can take that answer.
  const canUseTools = canTalk && !suspect;
  return (
    <main className="mx-auto flex h-dvh w-full max-w-5xl flex-col">
      <Route asked={asked} />
      <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[17rem_minmax(0,1fr)] md:grid-rows-1">
        <aside className="flex flex-col gap-4 px-4 pt-3 md:gap-8 md:pt-6">
          <Cast speaker={speaker} />
          <ClueBoard clues={clues} />
          {notes.length > 0 && <Notebook notes={notes} />}
        </aside>

        <section className="flex min-h-0 flex-col px-4 md:border-l md:border-rail md:px-8">
          <div className="flex justify-end pt-3">
            <label className="flex min-h-11 items-center gap-2 text-sm text-dim">
              Subtitles
              <select
                value={subtitles}
                onChange={(event) =>
                  setSubtitles(event.target.value as Language | "off")
                }
                className="min-h-11 rounded-md border border-rail bg-seat px-3 text-lamp"
              >
                <option value="off">Off</option>
                {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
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
                spokenIn={language}
                subtitles={subtitles}
              />
            ))}
            {phase === "over" && newspaper && (
              <li>
                {newspaper === "writing" ? (
                  <p role="status" className="text-dim">
                    The reporter is writing tomorrow&apos;s front page about
                    your case…
                  </p>
                ) : (
                  <div ref={frontPage}>
                    <FrontPage paper={newspaper} language={language} />
                  </div>
                )}
              </li>
            )}
          </ol>

          <div className="border-t border-rail py-4">
            {/* Always here, so that a file picked late still arrives. */}
            <input
              ref={papers}
              type="file"
              accept="image/*,application/pdf"
              aria-label="Photo or PDF to show"
              className="hidden"
              onChange={showPaper}
            />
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
                  {mic.on && " Say yes, or keep asking."}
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
            ) : phase === "call" ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p role="status" className="text-lg">
                  On the phone with Savita in the control room. Ask her for a
                  hint.
                </p>
                <BoardButton onClick={() => run.current?.abort()}>
                  Hang up
                </BoardButton>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2 text-sm">
                  <ToolButton disabled={!canUseTools} onClick={startNote}>
                    Take a note
                  </ToolButton>
                  <ToolButton
                    disabled={!canUseTools}
                    onClick={() => papers.current?.click()}
                  >
                    Show a paper
                  </ToolButton>
                  <ToolButton
                    disabled={!canUseTools}
                    onClick={phoneControlRoom}
                  >
                    Call the control room
                  </ToolButton>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex shrink-0 gap-2">
                    <p
                      role="status"
                      className="relative grid min-h-14 flex-1 place-items-center overflow-hidden rounded-md bg-seat px-5 font-board text-lg font-bold sm:w-52"
                    >
                      <span
                        aria-hidden
                        className="absolute inset-0 origin-left bg-board/30"
                        style={{ transform: `scaleX(${deaf ? 0 : mic.level})` }}
                      />
                      <span className="relative">
                        {ending
                          ? "The end"
                          : phase === "listening"
                            ? "Listening…"
                            : phase === "thinking"
                              ? "They heard you…"
                              : !mic.on
                                ? "Mic is off"
                                : noting
                                  ? "Say your note"
                                  : phase === "speaking"
                                    ? "Talk to interrupt"
                                    : "Your turn, just talk"}
                      </span>
                    </p>
                    <button
                      onClick={mic.on ? mute : openMic}
                      className="min-h-14 rounded-md border border-rail px-4 hover:border-dim"
                    >
                      {mic.on ? "Mute" : "Turn on mic"}
                    </button>
                  </div>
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
        <legend className="mb-3 text-dim">
          Which language will you speak?
        </legend>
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
      <Trailer silent={props.loading} />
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

function Notebook({ notes }: { notes: string[] }) {
  return (
    <section aria-label="Notebook" className="md:px-3">
      <h2 className="text-sm text-dim">Your notes</h2>
      <ul className="md:mt-3 md:flex md:flex-col md:gap-3">
        {notes.map((note, index) => (
          // A phone has room for the newest note only.
          <li
            key={index}
            className="hidden truncate last:block md:block md:whitespace-normal"
          >
            {note}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ToolButton(props: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="min-h-11 rounded-md border border-rail px-4 hover:border-dim disabled:text-dim"
      {...props}
    />
  );
}

function ScriptLine({
  entry,
  spokenIn,
  subtitles,
}: {
  entry: Entry;
  spokenIn: Language;
  subtitles: Language | "off";
}) {
  if ("savita" in entry)
    return (
      <li className="max-w-[62ch]">
        <p className="text-sm text-board">Savita, control room</p>
        <p className="text-lg leading-relaxed">{entry.savita}</p>
      </li>
    );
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
        {entry.emotion !== "calm" && (
          <span className="text-dim"> · {entry.emotion}</span>
        )}
      </p>
      <p className="text-lg leading-relaxed">{spoken(entry.text)}</p>
      {subtitles !== "off" && subtitles !== spokenIn && (
        <Subtitle line={entry} spoken={spokenIn} language={subtitles} />
      )}
    </li>
  );
}
