import type { Line, Voice } from "./types";

/**
 * The spoiler-free half of a story file. This is the only part of a story
 * that may be passed to client components.
 */
export type PublicCharacter = {
  id: string;
  name: string;
  nameHindi: string;
  role: string;
  look: string;
  suspect: boolean;
  voice: Voice;
};

export type PublicScene = {
  id: string;
  name: string;
  description: string;
  ambience: string[];
};

export type PublicStory = {
  title: string;
  titleHindi: string;
  tagline: string;
  synopsis: string;
  contentNote: string;
  language: string;
  player: { role: string; goal: string };
  clock: { start: string; end: string; maxTurns: number };
  characters: PublicCharacter[];
  scenes: PublicScene[];
  beats: { id: string; title: string; scene: string }[];
  openingLines: Line[];
};

/** What the home page shelf needs to know about a story. */
export type StoryCard = Pick<
  PublicStory,
  "title" | "titleHindi" | "tagline" | "synopsis" | "contentNote"
> & { id: string };
