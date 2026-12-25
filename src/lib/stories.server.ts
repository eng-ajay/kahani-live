import "server-only";

import blackout from "../../stories/blackout.json";
import type { PublicStory, StoryCard } from "./story";
import type { Line } from "./types";

/**
 * Story files hold the solution under "director", so they are only ever read
 * here, on the server. Client components get `public` through props.
 */
type DirectorClue = {
  id: string;
  name: string;
  source: string;
  requires: string[];
  fact: string;
  line: Line;
};

export type Director = {
  culprit: string;
  characters: Record<
    string,
    { nudges?: { missing: string; text: string; subtitle: string }[] }
  >;
  clues: DirectorClue[];
  proof: { suspect: string; allOf: string[] };
  confessionLines: Line[];
  endings: {
    id: string;
    title: string;
    titleHindi: string;
    lines: Line[];
    variants?: Record<string, Line>;
  }[];
};

type StoryFile = { id: string; public: PublicStory; director: Director };

const STORIES: Record<string, StoryFile> = {
  [blackout.id]: blackout as unknown as StoryFile,
};

export function listStoryIds(): string[] {
  return Object.keys(STORIES);
}

export function getPublicStory(id: string): PublicStory | null {
  return STORIES[id]?.public ?? null;
}

export function getDirector(id: string): Director | null {
  return STORIES[id]?.director ?? null;
}

export function listStoryCards(): StoryCard[] {
  return Object.values(STORIES).map(({ id, public: p }) => ({
    id,
    title: p.title,
    titleHindi: p.titleHindi,
    tagline: p.tagline,
    synopsis: p.synopsis,
    contentNote: p.contentNote,
  }));
}
