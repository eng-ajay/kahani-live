"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TURN_ENDPOINT } from "@/lib/config";
import { setAmbience, unlockAudio } from "@/lib/sound";
import type { PublicStory } from "@/lib/story";
import type {
  Clue,
  Ending,
  Line,
  StoryState,
  TurnRequest,
  TurnResponse,
} from "@/lib/types";
import { useMic } from "./useMic";
import { usePlayback } from "./usePlayback";

/**
 * The shared logic of the player: story state, turns, playback order, clues
 * and endings. It draws nothing. Each story's theme renders from this.
 */
export type Phase =
  | "intro"
  | "speaking"
  | "awaiting" // the player's turn
  | "listening" // mic held
  | "thinking" // waiting for the director
  | "error";

export type LedgerEntry = {
  clue: Clue;
  /** Story clock when it was found. */
  time: string;
  /** The spoken line that revealed it, in the story's language. */
  quote: string | null;
};

export type Session = {
  phase: Phase;
  state: StoryState;
  /** The line on screen. */
  line: Line | null;
  /** False when the current line has no audio and is shown as text only. */
  voiced: boolean;
  /** What the player last said. */
  asked: string | null;
  ledger: LedgerEntry[];
  /** Set when a clue has just been found, until dismissed. */
  freshClue: LedgerEntry | null;
  dismissClue: () => void;
  ending: Ending | null;
  clock: string;
  /** 0 at the first turn, 1 at the last. */
  progress: number;
  micAvailable: boolean;
  /** True after a mic press that produced no words. */
  micMissed: boolean;
  begin: () => void;
  say: (text: string) => void;
  retry: () => void;
  restart: () => void;
  skip: () => void;
  holdMic: () => void;
  releaseMic: () => void;
  /** Loudness of the voice right now, 0 to 1. */
  level: () => number;
};

const firstState = (): StoryState => ({
  beat: "arrival",
  scene: "study",
  turn: 0,
  clues: [],
  accused: null,
  history: [],
});

/** "12:00 AM" to minutes after midnight. */
function minutes(clock: string): number {
  const match = /^(\d+):(\d+)\s*(AM|PM)$/i.exec(clock.trim());
  if (!match) return 0;
  const hour = (Number(match[1]) % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return hour * 60 + Number(match[2]);
}

function clockAt(story: PublicStory, turn: number): string {
  const start = minutes(story.clock.start);
  const end = minutes(story.clock.end);
  const share = Math.min(1, turn / story.clock.maxTurns);
  const now = Math.round(start + (end - start) * share);
  const hour = Math.floor(now / 60) % 24;
  return `${hour % 12 || 12}:${String(now % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

/**
 * Add ?voice=off to the address to play without speech or sound: every line
 * is shown briefly instead. For clicking through the story in tests.
 */
function isSilent(): boolean {
  return (
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("voice") === "off"
  );
}

export function useStorySession(storyId: string, story: PublicStory): Session {
  const playback = usePlayback();
  const mic = useMic();

  const [phase, setPhase] = useState<Phase>("intro");
  const [state, setState] = useState<StoryState>(firstState);
  const [line, setLine] = useState<Line | null>(null);
  const [voiced, setVoiced] = useState(true);
  const [asked, setAsked] = useState<string | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [freshClue, setFreshClue] = useState<LedgerEntry | null>(null);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [micMissed, setMicMissed] = useState(false);

  const stateRef = useRef(state);
  const busy = useRef(false);
  /** Bumped on restart, so a late reply from the old game is ignored. */
  const game = useRef(0);
  const started = useRef(false);
  /** True while the page is hidden or gone. Nothing is spoken then. */
  const away = useRef(false);

  const speak = useCallback(
    async (lines: Line[]) => {
      if (away.current) return;
      await playback.play(lines, {
        silent: isSilent(),
        voiceOf: (id) => story.characters.find((c) => c.id === id)?.voice,
        onLine: (next, hasVoice) => {
          setLine(next);
          setVoiced(hasVoice);
        },
      });
    },
    [playback, story],
  );

  const ambienceFor = useCallback(
    (scene: string) =>
      setAmbience(isSilent() ? [] : (story.scenes.find((s) => s.id === scene)?.ambience ?? [])),
    [story],
  );

  const begin = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const mine = game.current;
    await unlockAudio();
    started.current = true;
    ambienceFor(stateRef.current.scene);
    setPhase("speaking");
    await speak(story.openingLines);
    if (mine !== game.current) return;
    busy.current = false;
    setPhase("awaiting");
  }, [ambienceFor, speak, story]);

  const say = useCallback(
    async (text: string) => {
      const playerText = text.trim();
      if (!playerText || busy.current || stateRef.current.beat === "ended") return;
      busy.current = true;
      const mine = game.current;
      setAsked(playerText);
      setMicMissed(false);
      setFreshClue(null);
      setPhase("thinking");

      let turn: TurnResponse;
      try {
        const request: TurnRequest = { storyId, state: stateRef.current, playerText };
        const res = await fetch(TURN_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
        });
        if (!res.ok) throw new Error(`Turn failed: ${res.status}`);
        turn = (await res.json()) as TurnResponse;
      } catch {
        if (mine !== game.current) return;
        busy.current = false;
        setPhase("error");
        return;
      }
      if (mine !== game.current) return;

      stateRef.current = turn.state;
      setState(turn.state);
      ambienceFor(turn.state.scene);
      setPhase("speaking");
      await speak(turn.lines);
      if (mine !== game.current) return;

      if (turn.newClue) {
        const entry: LedgerEntry = {
          clue: turn.newClue,
          time: clockAt(story, turn.state.turn),
          quote: turn.lines[0]?.text ?? null,
        };
        setLedger((entries) => [...entries, entry]);
        setFreshClue(entry);
      }
      if (turn.ending) setEnding(turn.ending);
      busy.current = false;
      setPhase("awaiting");
    },
    [ambienceFor, speak, story, storyId],
  );

  const retry = useCallback(() => {
    if (asked) void say(asked);
  }, [asked, say]);

  const reset = useCallback(() => {
    game.current++;
    busy.current = false;
    started.current = false;
    playback.stop();
    stateRef.current = firstState();
    setState(stateRef.current);
    setLine(null);
    setAsked(null);
    setLedger([]);
    setFreshClue(null);
    setEnding(null);
    setMicMissed(false);
  }, [playback]);

  const restart = useCallback(() => {
    reset();
    void begin();
  }, [begin, reset]);

  const releaseMic = useCallback(async () => {
    const heard = await mic.stop();
    if (heard) void say(heard);
    else setMicMissed(true);
  }, [mic, say]);

  // Next.js keeps a page mounted but hidden after navigating away, and runs
  // effect cleanups then. Go quiet while hidden; pick the ambience up on return.
  useEffect(() => {
    away.current = false;
    if (started.current) ambienceFor(stateRef.current.scene);
    return () => {
      away.current = true;
      setAmbience([]);
    };
  }, [ambienceFor]);

  return useMemo(
    () => ({
      phase: mic.listening && phase === "awaiting" ? "listening" : phase,
      state,
      line,
      voiced,
      asked,
      ledger,
      freshClue,
      dismissClue: () => setFreshClue(null),
      ending,
      // The story always ends at dawn, however few turns it took.
      clock: state.beat === "ended" ? story.clock.end : clockAt(story, state.turn),
      progress: state.beat === "ended" ? 1 : Math.min(1, state.turn / story.clock.maxTurns),
      micAvailable: mic.available,
      micMissed,
      begin: () => void begin(),
      say: (text: string) => void say(text),
      retry,
      restart,
      skip: playback.skip,
      holdMic: mic.start,
      releaseMic: () => void releaseMic(),
      level: playback.level,
    }),
    [phase, mic, state, line, voiced, asked, ledger, freshClue, ending, story, micMissed, begin, say, retry, restart, playback, releaseMic],
  );
}
