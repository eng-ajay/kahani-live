// Stories contain their own solutions, so they must never reach the browser.
import "server-only";
import blackout from "../../stories/blackout.json";
import type { Story } from "./director";

const STORIES: Record<string, Story> = {
  blackout: blackout as unknown as Story,
};

export function getStory(id: string): Story | undefined {
  return Object.hasOwn(STORIES, id) ? STORIES[id] : undefined;
}
