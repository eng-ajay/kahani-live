import { readdirSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { StoryPlayer } from "@/components/StoryPlayer";
import { getPublicStory, listStoryIds } from "@/lib/stories.server";
import { COVERS } from "@/themes/covers";

export function generateStaticParams() {
  return listStoryIds().map((id) => ({ id }));
}

export async function generateMetadata(props: PageProps<"/story/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const story = getPublicStory(id);
  if (!story) return {};
  return {
    title: `${story.titleHindi} · ${story.title}`,
    description: story.synopsis,
  };
}

/** "bulbul:v4-pro" to "Bulbul v4 Pro". */
function voiceLabel(): string {
  return (process.env.SARVAM_TTS_MODEL || "bulbul:v4-pro")
    .split(/[:\-]/)
    .map((part) => (/^v\d/.test(part) ? part : part[0].toUpperCase() + part.slice(1)))
    .join(" ");
}

/** Cue files that exist, e.g. public/sfx/door_creak.mp3 gives "door_creak". */
function soundFiles(): string[] {
  try {
    return readdirSync(path.join(process.cwd(), "public", "sfx"))
      .filter((file) => file.endsWith(".mp3"))
      .map((file) => file.slice(0, -4));
  } catch {
    return [];
  }
}

/**
 * The page waits for its story instead of streaming it in behind a placeholder.
 * Stories are small local files, so the wait is nothing, and arriving whole is
 * what lets the cover on the home page open straight into the world.
 */
export const instant = false;

export default async function StoryPage({ params }: PageProps<"/story/[id]">) {
  const { id } = await params;
  // Only the public half of the story file leaves the server.
  const story = getPublicStory(id);
  if (!story || !COVERS[id]) notFound();

  return (
    // Shares its name with the story's cover on the home page, so the cover opens into the world.
    <ViewTransition name={`world-${id}`} share="world" default="none">
      <StoryPlayer storyId={id} story={story} voiceLabel={voiceLabel()} soundFiles={soundFiles()} />
    </ViewTransition>
  );
}
