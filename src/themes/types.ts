import type { Session } from "@/hooks/useStorySession";
import type { PublicStory } from "@/lib/story";

/**
 * What every story theme receives. A theme owns everything the player sees
 * and hears on its page; the session owns the logic.
 */
export type ThemeProps = {
  storyId: string;
  story: PublicStory;
  session: Session;
  /** Name of the speech model, for the voice credit. */
  voiceLabel: string;
};
