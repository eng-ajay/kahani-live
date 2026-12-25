"use client";

import { useEffect } from "react";
import { useStorySession } from "@/hooks/useStorySession";
import { setSoundFiles } from "@/lib/sound";
import type { PublicStory } from "@/lib/story";
import { THEMES } from "@/themes";

/**
 * The player: the same for every story. The logic lives in useStorySession and is the same for every
 * story; everything on screen comes from the story's theme.
 *
 * `story` is the public half of the story file. Never pass the director here.
 */
export function StoryPlayer({
  storyId,
  story,
  voiceLabel,
  soundFiles,
}: {
  storyId: string;
  story: PublicStory;
  voiceLabel: string;
  /** Names of the cue files that exist in public/sfx, without ".mp3". */
  soundFiles: string[];
}) {
  useEffect(() => setSoundFiles(soundFiles), [soundFiles]);
  const session = useStorySession(storyId, story);
  const Theme = THEMES[storyId];
  return <Theme storyId={storyId} story={story} session={session} voiceLabel={voiceLabel} />;
}
