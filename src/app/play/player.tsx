"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";
import type { Mood } from "@/components/figures";
import { Icon } from "@/components/icons";
import { NameStrip, OPENING_MOODS, Stage } from "@/components/stage";
import type { Language } from "@/lib/sarvam";
import {
  CAST,
  CLUES,
  CLUE_TEXT,
  IDEAS,
  LANGUAGE_NAMES,
  MAX_PAPER_BYTES,
  MAX_QUESTIONS,
  PAPERS,
  PROOF,
  SUSPECTS,
  type Character,
  type Clue,
  type Ending,
  type Line,
  type Newspaper,
  type Suspect,
  type TurnRequest,
  type TurnResponse,
} from "@/lib/story";
import { CallPanel } from "./call-panel";
import { callControlRoom, MicError } from "./control-room";
import { Evidence, Notebook } from "./evidence";
import { FrontPage, type PaperState } from "./front-page";
import { shrinkPhoto } from "./photo";
import { Header } from "./header";
import { Faces, Portrait, ScriptLine, spoken, type Entry } from "./script";
import { TrainSound } from "./train-sound";
import { Trailer } from "./trailer";
import { useMic, type MicMode } from "./use-mic";
import { VOICE_RATE, Voice } from "./voice";

type Phase =
  | "intro"
  | "thinking"
  | "speaking"
  | "listening"
  | "yours"
  /** On a call with the control room. */
  | "call"
  | "over";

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
/** After this much quiet, the game shows what the player could ask. */
const STUCK_MS = 9000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
  const [paperOpen, setPaperOpen] = useState(false);
  /** The newspaper can be read in any language, whatever they spoke. */
  const [paperLanguage, setPaperLanguage] = useState<Language>("hi-IN");
  const [paperState, setPaperState] = useState<PaperState>("");
  const editions = useRef(new Map<Language, Newspaper>());
  /** The player pressed "Name the thief" or "Show a paper", and picks one. */
  const [picking, setPicking] = useState<"thief" | "paper" | null>(null);
  /** A clue from the last answer. The sign in the train tells it. */
  const [fresh, setFresh] = useState<Clue | null>(null);
  /** The characters look at a paper. */
  const [reading, setReading] = useState(false);
  /** The player has been quiet for a while. */
  const [stuck, setStuck] = useState(false);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState("");
  // While a spoken turn is thinking, the player can still go on talking.
  const [bySpeech, setBySpeech] = useState(false);

  const [trainOn, setTrainOn] = useState(true);
  const [savitaTalks, setSavitaTalks] = useState(false);

  const audio = useRef<AudioContext | null>(null);
  /** Every voice goes through here, so the mouths can follow it. */
  const voices = useRef<AnalyserNode | null>(null);
  const train = useRef<TrainSound | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const run = useRef<AbortController | null>(null);
  const playing = useRef<Promise<void>>(Promise.resolve());
  // What the next turn sends. Ahead of the screen, which waits for each voice.
  const story = useRef(newStory());
  const nextId = useRef(0);
  const script = useRef<HTMLOListElement>(null);
  const papers = useRef<HTMLInputElement>(null);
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
  }, [entries, phase, suspect, ending, stuck, picking]);

  useEffect(() => {
    if (phase !== "yours") return;
    const timer = setTimeout(() => setStuck(true), STUCK_MS);
    return () => {
      clearTimeout(timer);
      setStuck(false);
    };
  }, [phase]);

  // The paper lands on the table when the last line is spoken.
  const paperIsOut =
    phase === "over" && typeof newspaper === "object" && newspaper !== null;
  useEffect(() => {
    if (!paperIsOut) return;
    const timer = setTimeout(() => setPaperOpen(true), 900);
    return () => clearTimeout(timer);
  }, [paperIsOut]);

  useEffect(() => {
    const analyser = voices.current;
    const { style } = stage.current ?? {};
    if (!speaker || !analyser || !style) return;
    const samples = new Float32Array(analyser.fftSize);
    let mouth = 0;
    let frame = 0;
    const follow = () => {
      analyser.getFloatTimeDomainData(samples);
      const loud = Math.sqrt(
        samples.reduce((sum, value) => sum + value * value, 0) / samples.length,
      );
      const target = Math.min(1, loud * 7);
      mouth += (target - mouth) * (target > mouth ? 0.6 : 0.35);
      style.setProperty("--mouth", mouth.toFixed(3));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => {
      cancelAnimationFrame(frame);
      style.setProperty("--mouth", "0");
    };
  }, [speaker]);

  useEffect(() => {
    train.current?.set(
      !trainOn || phase === "intro" || phase === "over" || phase === "call"
        ? "off"
        : phase === "speaking"
          ? "loud"
          : "quiet",
    );
  }, [phase, trainOn]);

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
      setPaperOpen(false);
    },
    [],
  );

  function addNote(note: string) {
    setNotes((notes) => [...notes, note]);
    addEntry({ note });
  }

  function addEntry(
    entry:
      | { you: string; picture?: string }
      | { note: string }
      | { now: Language }
      | (Line & { language: Language }),
  ) {
    const id = nextId.current++;
    setEntries((before) => [...before, { id, ...entry }]);
  }

  /** The story goes on, in another language. */
  function changeLanguage(next: Language) {
    if (next === language) return;
    setLanguage(next);
    addEntry({ now: next });
  }

  /** From the menu. The characters stop first, so no old line comes after it. */
  async function pickLanguage(next: Language) {
    pauseStory();
    await playing.current;
    changeLanguage(next);
  }

  async function perform(
    lines: Line[],
    language: Language,
    signal: AbortSignal,
  ) {
    // Load every voice now, so there is no gap between lines.
    const clips: Voice[] = [];
    for (const line of lines)
      clips.push(new Voice(line, language, signal, clips.at(-1)));
    for (const [index, line] of lines.entries()) {
      const loaded = await clips[index].ready;
      addEntry({ ...line, language });
      // When the player interrupts, the rest is shown but not spoken.
      if (signal.aborted) continue;
      setPhase("speaking");
      setSpeaker(line.character);
      if (loaded) await clips[index].play(voices.current!, signal);
      else setNotice("A voice did not load, so read that line instead.");
    }
  }

  async function takeTurn(
    action: TurnRequest["action"],
    {
      audio: clip,
      paper,
      picture,
    }: { audio?: Blob; paper?: File; picture?: string } = {},
  ) {
    run.current?.abort();
    const controller = new AbortController();
    run.current = controller;
    const { signal } = controller;
    await playing.current; // Lets cut-off lines reach the screen first.
    setPicking(null);
    setFresh(null);
    setReading(paper !== undefined);
    setNotice("");
    setBySpeech(clip !== undefined);
    setPhase("thinking");
    if (action.type === "say" && action.text) addEntry({ you: action.text });
    if (paper) addEntry({ you: "Look at this paper.", picture });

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
      changeLanguage(reply.language);
      if (clip) addEntry({ you: reply.heard });
      story.current.history.push({ who: "you", text: reply.heard });
      // A paper is free: the train does not move.
      if (!paper) {
        story.current.asked = Math.min(story.current.asked + 1, MAX_QUESTIONS);
        setAsked(story.current.asked);
        if (trainOn) train.current?.chime();
      }
    }
    story.current.history.push(
      ...reply.lines.map(({ character, text }) => ({ who: character, text })),
    );
    const isNew = reply.clues.find(
      (clue) => !story.current.clues.includes(clue),
    );
    story.current.clues = [
      ...new Set([...story.current.clues, ...reply.clues]),
    ];
    const found = story.current.clues;
    setEnding(reply.ending);
    setSuspect(reply.accuses);
    if (reply.ending) void readNewspaper(reply.ending, reply.language, signal);

    playing.current = perform(reply.lines, reply.language, signal);
    await playing.current;
    setClues(found);
    if (signal.aborted) return;
    if (isNew && !reply.ending) {
      setFresh(isNew);
      train.current?.found();
    }

    setSpeaker(null);
    if (reply.ending) mic.close();
    setPhase(reply.ending ? "over" : "yours");
  }

  function begin() {
    // Browsers allow sound and the mic only after a tap, so both start here.
    if (!audio.current) {
      const context = new AudioContext({ sampleRate: VOICE_RATE });
      audio.current = context;
      voices.current = context.createAnalyser();
      voices.current.fftSize = 1024;
      voices.current.connect(context.destination);
      train.current = new TrainSound(context);
    }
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

  async function orderNewspaper(
    ending: Ending,
    language: Language,
    signal: AbortSignal,
  ): Promise<Newspaper> {
    const response = await fetch("/api/newspaper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: LANGUAGE_NAMES[language],
        outcome: `${ENDINGS[ending].title}. ${ENDINGS[ending].detail}`,
        stops: story.current.asked,
        clues: story.current.clues.map((clue) => CLUE_TEXT[clue].detail),
        // The reporter takes at most 100 lines.
        lines: story.current.history.slice(-100).map(({ who, text }) => ({
          who: who === "you" ? "Detective" : CAST[who].name,
          text: spoken(text),
        })),
      }),
      signal,
    });
    if (!response.ok)
      throw new Error(`Newspaper: ${response.status}`, {
        cause: response.status,
      });
    const paper: Newspaper = await response.json();
    editions.current.set(language, paper);
    return paper;
  }

  /** The reporter starts while the ending still plays, so the wait is short. */
  async function readNewspaper(
    ending: Ending,
    language: Language,
    signal: AbortSignal,
  ) {
    editions.current.clear();
    setPaperState("");
    setNewspaper("writing");
    try {
      setNewspaper(await orderNewspaper(ending, language, signal));
      setPaperLanguage(language);
    } catch {
      if (signal.aborted) return;
      setNewspaper(null);
      setNotice("The morning paper did not arrive this time.");
    }
  }

  /** The same case, in another language. */
  async function readIn(next: Language) {
    const signal = run.current?.signal;
    if (!ending || !signal) return;
    setPaperState("writing");
    try {
      const paper =
        editions.current.get(next) ??
        (await orderNewspaper(ending, next, signal));
      if (signal.aborted) return;
      setNewspaper(paper);
      setPaperLanguage(next);
      setPaperState("");
    } catch (error) {
      if (signal.aborted) return;
      const isBusy = error instanceof Error && error.cause === 429;
      setPaperState(isBusy ? "busy" : "failed");
    }
  }

  /** Stops the characters, so the player can do something else. */
  function pauseStory() {
    run.current?.abort();
    endNote();
    setSpeaker(null);
    setPicking(null);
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
    mic.clear(); // Half a note must not turn into a question.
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
      if (text) addNote(text);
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
    const signal = startReading();
    try {
      const paper = await shrinkPhoto(file);
      if (signal.aborted) return;
      if (paper.size > MAX_PAPER_BYTES) {
        setPhase("yours");
        setNotice("That file is too large. Choose one under 4 MB.");
      } else
        void takeTurn(
          { type: "say" },
          {
            paper,
            picture: paper.type.startsWith("image/")
              ? URL.createObjectURL(paper)
              : undefined,
          },
        );
    } catch {
      if (signal.aborted) return;
      setPhase("yours");
      setNotice("That file did not open. Try a photo or a PDF.");
    }
  }

  /** The game is busy from here on, so nothing else can start before the turn. */
  function startReading(): AbortSignal {
    pauseStory();
    const controller = new AbortController();
    run.current = controller;
    setBySpeech(false);
    setReading(true);
    setPhase("thinking");
    return controller.signal;
  }

  async function showStoryPaper({ file, needs }: (typeof PAPERS)[number]) {
    const signal = startReading();
    try {
      const response = await fetch(file, { signal });
      if (!response.ok) throw new Error(`Paper: ${response.status}`);
      const paper = new File([await response.blob()], "paper.png", {
        type: "image/png",
      });
      if (signal.aborted) return;
      void takeTurn({ type: "say", paperOf: needs }, { paper, picture: file });
    } catch {
      if (signal.aborted) return;
      setPhase("yours");
      setNotice("That paper did not load. Try once more.");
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
      await callControlRoom(
        language,
        controller.signal,
        (who, text) =>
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
        setSavitaTalks,
      );
    } catch (error) {
      problem =
        error instanceof MicError
          ? "Savita needs your mic. Allow it in your browser, then call again."
          : "The control room did not answer. Try again in a while.";
    }
    if (!audio.current) return; // The player left the game.
    setSavitaTalks(false);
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

  function playAgain() {
    setPaperOpen(false);
    setPhase("intro");
  }

  function askIdea(text: string) {
    endNote();
    void takeTurn({ type: "say", text });
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    if (noting) addNote(text);
    endNote();
    if (noting) return;
    void takeTurn({ type: "say", text, confirming: suspect ?? undefined });
  }

  const boarding = phase === "thinking" && entries.length === 0;
  const waiting = phase === "intro" || boarding;
  // An ending always plays to its last line.
  const canTalk = phase === "yours" || (phase === "speaking" && !ending);
  // An accusation waits for a yes, so nothing else can take that answer.
  const canUseTools = canTalk && !suspect;

  const moods: Partial<Record<Character, Mood>> = waiting ? OPENING_MOODS : {};
  if (!waiting)
    for (const entry of entries)
      if ("character" in entry) moods[entry.character] = entry.emotion;
  const last = entries.at(-1);

  const showIdeas =
    phase === "yours" && !suspect && !noting && (asked === 0 || stuck);
  const ideas = showIdeas
    ? CLUES.filter((clue) => !clues.includes(clue))
        .slice(0, 2)
        .map((clue) => IDEAS[language][clue])
    : [];

  return (
    <main
      className={`mx-auto flex w-full max-w-[110rem] flex-col lg:h-dvh ${waiting ? "min-h-dvh" : "h-dvh"}`}
    >
      <Faces />
      <Header
        asked={waiting ? 0 : asked}
        standing={waiting}
        found={fresh ? CLUE_TEXT[fresh].title : undefined}
      />
      <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.8fr)_minmax(25rem,1fr)] lg:grid-rows-1 lg:gap-8 lg:px-8 lg:pb-6">
        <div className="flex min-h-0 flex-col gap-3 lg:gap-4">
          <div
            ref={stage}
            className="shrink-0 overflow-hidden border-y border-ink bg-leaf lg:rounded-md lg:border"
          >
            <div className="stage-box h-[24dvh] w-full overflow-hidden max-lg:[@media(max-height:700px)]:h-[17dvh] lg:aspect-[20/11] lg:h-auto lg:max-h-[calc(100dvh-23.5rem)]">
              <ViewTransition name="carriage" share="carriage" default="none">
                <Stage
                  asked={waiting ? 0 : asked}
                  speaker={waiting ? null : speaker}
                  moods={moods}
                  still={waiting || phase === "over"}
                  thread={!waiting && clues.includes("red_thread")}
                  label="Inspector Rao, Meera and Chotu in the last coach"
                />
              </ViewTransition>
            </div>
            <NameStrip speaker={waiting ? null : speaker} />
          </div>
          {waiting ? (
            <HowTo className="hidden grid-cols-3 lg:grid" />
          ) : (
            <div
              className={`flex shrink-0 flex-col gap-3 px-4 lg:flex-row lg:gap-6 lg:px-0 ${phase === "over" ? "max-lg:hidden" : ""}`}
            >
              <Evidence
                clues={clues}
                questions={MAX_QUESTIONS - asked}
                language={language}
                onAsk={showIdeas ? askIdea : undefined}
              />
              {notes.length > 0 && (
                <div className="lg:hidden">
                  <Notebook notes={notes} />
                </div>
              )}
            </div>
          )}
        </div>

        {waiting ? (
          <Setup
            language={language}
            onLanguage={setLanguage}
            onBegin={begin}
            loading={boarding}
            notice={notice}
          />
        ) : (
          <section className="flex min-h-0 flex-col px-4 lg:px-0">
            <div className="flex items-center justify-between gap-2 border-b border-line py-1 sm:gap-3 text-sm text-soft lg:pt-0">
              <button
                type="button"
                aria-pressed={trainOn}
                onClick={() => setTrainOn(!trainOn)}
                className="flex min-h-11 items-center gap-2 rounded-sm hover:text-ink"
              >
                <Icon name={trainOn ? "sound" : "soundOff"} />
                <span className="max-2xl:sr-only">Train sound</span>
              </button>
              <label className="flex min-h-11 items-center gap-1.5 sm:gap-2">
                <span className="max-sm:sr-only">Speaking</span>
                <Icon name="mic" className="size-5 sm:hidden" />
                <select
                  value={language}
                  disabled={!canUseTools || noting}
                  onChange={(event) =>
                    pickLanguage(event.target.value as Language)
                  }
                  className="min-h-9 rounded-sm border border-line bg-sheet px-2 text-base text-ink max-sm:w-24 max-sm:px-1 enabled:hover:border-ink"
                >
                  <LanguageOptions />
                </select>
              </label>
              <label className="flex min-h-11 items-center gap-1.5 sm:gap-2">
                Subtitles
                <select
                  value={subtitles}
                  onChange={(event) =>
                    setSubtitles(event.target.value as Language | "off")
                  }
                  className="min-h-9 rounded-sm border border-line bg-sheet px-2 text-base text-ink hover:border-ink max-sm:w-24 max-sm:px-1"
                >
                  <option value="off">Off</option>
                  <LanguageOptions />
                </select>
              </label>
            </div>
            <ol
              ref={script}
              aria-live="polite"
              aria-label="Script"
              className="relative flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto py-4 pr-2"
            >
              {entries.map((entry) => (
                <ScriptLine
                  key={entry.id}
                  entry={entry}
                  subtitles={subtitles}
                  current={entry === last && speaker !== null}
                />
              ))}
            </ol>

            <div className="border-t border-ink pt-3 pb-4 lg:pb-0">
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
                <p role="status" className="mb-3 font-medium text-red">
                  {notice}
                </p>
              )}
              {phase === "over" && ending ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-3xl leading-tight text-red">
                      {ENDINGS[ending].title}
                    </h2>
                    <p className="text-soft">{ENDINGS[ending].detail}</p>
                  </div>
                  {newspaper === "writing" && (
                    <p role="status" className="press text-soft">
                      The reporter is writing tomorrow&apos;s front page about
                      your case…
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    {paperIsOut && (
                      <MainButton onClick={() => setPaperOpen(true)}>
                        Read the front page
                      </MainButton>
                    )}
                    <PlainButton onClick={playAgain}>Play again</PlainButton>
                  </div>
                </div>
              ) : suspect && phase === "yours" ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-lg">
                    <strong className="font-semibold">
                      Arrest {CAST[suspect].name}?
                    </strong>{" "}
                    This ends the story.
                    {clues.length < PROOF &&
                      ` You need ${PROOF} clues to prove it, and you have ${clues.length}.`}
                    {mic.on && " Say yes, or keep asking."}
                  </p>
                  <div className="flex gap-3">
                    <PlainButton onClick={() => setSuspect(null)}>
                      Not yet
                    </PlainButton>
                    <MainButton
                      onClick={() => takeTurn({ type: "accuse", suspect })}
                    >
                      Arrest
                    </MainButton>
                  </div>
                </div>
              ) : picking === "paper" && phase === "yours" ? (
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-lg font-semibold">
                        What will you show them?
                      </p>
                      <p className="text-soft">
                        {clues.length < CLUES.length
                          ? "It is free. Some clues bring a new paper."
                          : "It is free."}
                      </p>
                    </div>
                    <PlainButton onClick={() => setPicking(null)}>
                      Not yet
                    </PlainButton>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2 text-sm leading-tight font-medium">
                    {PAPERS.filter(
                      ({ needs }) => !needs || clues.includes(needs),
                    ).map((paper) => (
                      <button
                        key={paper.file}
                        type="button"
                        onClick={() => showStoryPaper(paper)}
                        className="flex flex-col items-center gap-1.5 rounded-md border border-ink bg-sheet p-1.5 transition-colors hover:bg-board"
                      >
                        <Image
                          src={paper.file}
                          alt=""
                          width={720}
                          height={480}
                          unoptimized
                          className="aspect-[3/2] w-full rounded-sm object-cover"
                        />
                        {paper.title}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => papers.current?.click()}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-ink p-1.5 transition-colors hover:bg-fold"
                    >
                      <Icon name="paper" className="size-7" />
                      Your own photo or PDF
                    </button>
                  </div>
                </div>
              ) : picking === "thief" && phase === "yours" ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-lg font-semibold">Who took the red bag?</p>
                  <div className="flex flex-wrap gap-3">
                    {SUSPECTS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPicking(null);
                          setSuspect(id);
                        }}
                        className="flex items-center gap-3 rounded-md border border-ink bg-sheet py-1 pr-4 pl-1 text-lg font-semibold transition-colors hover:bg-board"
                      >
                        <Portrait of={id} />
                        {CAST[id].name}
                      </button>
                    ))}
                    <PlainButton onClick={() => setPicking(null)}>
                      Not yet
                    </PlainButton>
                  </div>
                </div>
              ) : phase === "call" ? (
                <CallPanel
                  talking={savitaTalks}
                  onHangUp={() => run.current?.abort()}
                />
              ) : (
                <div className="flex flex-col gap-3">
                  {ideas.length > 0 && (
                    <div
                      role="group"
                      aria-label="Ideas"
                      className="flex flex-wrap items-center gap-2 lg:hidden"
                    >
                      <p className="font-medium">Try asking</p>
                      {ideas.map((idea) => (
                        <button
                          key={idea}
                          type="button"
                          lang={language}
                          onClick={() => askIdea(idea)}
                          className="min-h-11 rounded-md bg-board px-3 text-left leading-tight font-medium transition-colors not-first-of-type:max-lg:hidden hover:bg-ink hover:text-white"
                        >
                          {idea}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <p
                      role="status"
                      data-live={(!deaf && mic.on) || undefined}
                      className="relative flex min-h-14 flex-1 items-center gap-3 overflow-hidden rounded-md border border-line bg-fold px-4 text-lg font-semibold data-live:border-red data-live:bg-red data-live:text-sheet"
                    >
                      <span
                        aria-hidden
                        className="absolute inset-0 origin-left bg-red-deep"
                        style={{ transform: `scaleX(${deaf ? 0 : mic.level})` }}
                      />
                      <Icon
                        name={mic.on ? "mic" : "micOff"}
                        className="relative size-6"
                      />
                      <span className="relative">
                        {ending
                          ? "The end"
                          : phase === "listening"
                            ? "Listening…"
                            : phase === "thinking"
                              ? reading
                                ? "They are reading it…"
                                : "They heard you…"
                              : !mic.on
                                ? "Mic is off"
                                : noting
                                  ? "Say your note"
                                  : phase === "speaking"
                                    ? "Talk to interrupt"
                                    : "Your turn, just talk"}
                      </span>
                    </p>
                    {noting ? (
                      <PlainButton onClick={pauseStory}>Cancel</PlainButton>
                    ) : (
                      <PlainButton onClick={mic.on ? mute : openMic}>
                        {mic.on ? "Mute" : "Turn on mic"}
                      </PlainButton>
                    )}
                  </div>
                  <form onSubmit={send} className="flex min-w-0 gap-2">
                    <input
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      maxLength={300}
                      aria-label={
                        noting ? "Type your note" : "Type your question"
                      }
                      placeholder={
                        noting ? "Or type your note" : "Or type your question"
                      }
                      className="min-h-12 min-w-0 flex-1 rounded-md border border-line bg-sheet px-4 text-lg placeholder:text-soft hover:border-ink"
                    />
                    <PlainButton disabled={!canTalk || !draft.trim()}>
                      {noting ? "Save" : "Ask"}
                    </PlainButton>
                  </form>
                  {noting ? (
                    <div className="lg:min-h-24">
                      <p className="text-soft">
                        Only you see your notes. Nobody on the train hears this,
                        and it is free.
                      </p>
                      {notes.length > 0 && (
                        <div className="mt-2 max-lg:hidden">
                          <Notebook notes={notes} />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2 text-sm leading-tight lg:grid-cols-2">
                      <ToolButton
                        icon="note"
                        disabled={!canUseTools}
                        about={
                          notes.length
                            ? "Read or add one"
                            : "Speak, and we write it"
                        }
                        onClick={startNote}
                      >
                        Take a note
                      </ToolButton>
                      <ToolButton
                        icon="paper"
                        disabled={!canUseTools}
                        about="See how they react"
                        onClick={() => {
                          pauseStory();
                          setPicking("paper");
                        }}
                      >
                        Show a paper
                      </ToolButton>
                      <ToolButton
                        icon="phone"
                        disabled={!canUseTools}
                        about="Savita helps, for free"
                        onClick={phoneControlRoom}
                      >
                        Call for a hint
                      </ToolButton>
                      <ToolButton
                        icon="arrest"
                        ready={clues.length >= PROOF}
                        disabled={!canUseTools}
                        about={
                          clues.length >= PROOF
                            ? "You have the proof"
                            : `Find ${PROOF} clues first`
                        }
                        onClick={() => {
                          pauseStory();
                          setPicking("thief");
                        }}
                      >
                        Name the thief
                      </ToolButton>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
      {paperIsOut && ending && (
        <FrontPage
          paper={newspaper}
          language={paperLanguage}
          state={paperState}
          onLanguage={readIn}
          ending={ending}
          stamp={ENDINGS[ending].title}
          open={paperOpen}
          onClose={() => setPaperOpen(false)}
          onAgain={playAgain}
        />
      )}
    </main>
  );
}

function LanguageOptions() {
  return Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
    <option key={code} value={code}>
      {name}
    </option>
  ));
}

function MainButton(props: React.ComponentProps<"button">) {
  return (
    <button
      {...props}
      className="min-h-12 rounded-md bg-red px-6 text-lg font-semibold text-sheet transition-colors hover:bg-red-deep disabled:bg-soft"
    />
  );
}

function PlainButton(props: React.ComponentProps<"button">) {
  return (
    <button
      {...props}
      className="min-h-12 shrink-0 rounded-md border border-ink px-5 font-medium transition-colors hover:bg-fold disabled:border-line disabled:text-soft disabled:hover:bg-transparent"
    />
  );
}

function ToolButton({
  icon,
  about,
  ready,
  children,
  ...props
}: React.ComponentProps<"button"> & {
  icon: React.ComponentProps<typeof Icon>["name"];
  /** What it does. A phone has no room for it. */
  about: string;
  /** This is the next thing to do. */
  ready?: boolean;
}) {
  return (
    <button
      type="button"
      className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-md border px-1 py-1.5 transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-3 enabled:hover:border-ink disabled:bg-transparent disabled:text-soft ${ready ? "border-ink bg-board" : "border-line bg-sheet"}`}
      {...props}
    >
      <Icon
        name={icon}
        className="size-5 max-lg:[@media(max-height:700px)]:hidden lg:size-6"
      />
      <span className="text-center lg:text-left">
        <span className="block font-semibold lg:text-base lg:leading-tight">
          {children}
        </span>
        <span aria-hidden className="hidden lg:block">
          {about}
        </span>
      </span>
    </button>
  );
}

const HOW_TO = [
  "Talk to anyone, out loud. Each question takes the train one stop.",
  `Find at least ${PROOF} clues.`,
  "Name the thief before Virar.",
];

function HowTo({ className }: { className: string }) {
  return (
    <ol className={`gap-6 text-lg leading-snug ${className}`}>
      {HOW_TO.map((step, index) => (
        <li key={step} className="flex gap-3 max-lg:mt-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-base font-semibold text-white">
            {index + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
  );
}

/** The side of the screen where the player gets ready. */
function Setup(props: {
  language: Language;
  onLanguage: (language: Language) => void;
  onBegin: () => void;
  loading: boolean;
  notice: string;
}) {
  return (
    <section className="flex min-h-0 flex-col gap-6 px-4 py-6 lg:gap-5 xl:gap-6 lg:overflow-y-auto lg:px-1 lg:py-1">
      <div>
        <h1 className="font-display text-5xl leading-[1.02] text-balance 2xl:text-6xl">
          The last local to Virar
        </h1>
        <p className="mt-3 max-w-[52ch] text-lg leading-normal text-soft">
          A red bag has vanished on the last train of the night. You are the
          detective, and Inspector Rao is with you.
        </p>
        <HowTo className="mt-4 lg:hidden" />
      </div>
      <fieldset disabled={props.loading}>
        <legend className="mb-3 font-semibold">
          Which language will you start in?
        </legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
            <label
              key={code}
              className="flex min-h-11 cursor-pointer items-center rounded-md border border-line bg-sheet px-4 text-lg transition-colors hover:border-ink has-checked:border-red has-checked:bg-red has-checked:text-sheet has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-red"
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
        <p className="mt-3 text-soft">
          Change it any time. Talk in another language, and they answer in it.
        </p>
      </fieldset>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <MainButton onClick={props.onBegin} disabled={props.loading}>
          {props.loading ? "Boarding…" : "Board the train"}
        </MainButton>
        <Link
          href="/"
          className="flex min-h-12 items-center underline decoration-line underline-offset-4 hover:decoration-red"
        >
          Back to all stories
        </Link>
      </div>
      <Trailer silent={props.loading} />
      <p className="text-sm text-soft">
        Use headphones for the best sound. All voices are AI, made with Sarvam
        Bulbul.
      </p>
      {props.notice && (
        <p role="status" className="font-medium text-red">
          {props.notice}
        </p>
      )}
    </section>
  );
}
