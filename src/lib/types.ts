import type { Emotion, Language } from "./sarvam";

export type Line = {
  character: string;
  text: string;
  subtitle: string;
  emotion?: Emotion;
  sfxBefore?: string;
  sfxAfter?: string;
};
export type Voice = { speaker: string; language: Language };
export type Clue = { id: string; name: string; fact: string };
export type Ending = { id: string; title: string; titleHindi: string };
export type Beat = "arrival" | "questioning" | "accusation" | "choice" | "ended";
export type StoryState = {
  beat: Beat;
  scene: string;
  turn: number;
  clues: string[];
  accused: string | null;
  history: { speaker: string; text: string }[]; // "player" or a character id
};
export type TurnRequest = {
  storyId: string;
  state: StoryState;
  playerText: string;
};
export type TurnResponse = {
  lines: Line[];
  state: StoryState;
  newClue: Clue | null;
  ending: Ending | null;
};
