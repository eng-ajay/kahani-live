"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import type { Language } from "@/lib/sarvam";
import { LANGUAGE_NAMES } from "@/lib/story";

/** Hindi is the original. Content Studio dubbed the others. */
const TRAILERS: Language[] = ["hi-IN", "ta-IN", "te-IN", "bn-IN"];

/** A 15 second scene to hear before the game starts. */
export function Trailer({ silent }: { silent: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState<Language | null>(null);

  useEffect(() => {
    if (silent) audio.current?.pause();
  }, [silent]);

  // Next.js hides a page the player leaves, and hidden audio plays on.
  useLayoutEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, []);

  function toggle(language: Language) {
    const player = audio.current!;
    if (playing === language) return player.pause();
    player.src = `/trailer/${language}.mp3`;
    player.play().then(
      () => setPlaying(language),
      () => setPlaying(null),
    );
  }

  return (
    <div role="group" aria-label="Trailer">
      <p className="mb-3 font-semibold">Hear the trailer, 15 seconds</p>
      <audio
        ref={audio}
        onPause={() => setPlaying(null)}
        onEnded={() => setPlaying(null)}
      />
      <div className="flex flex-wrap gap-2">
        {TRAILERS.map((language) => (
          <button
            key={language}
            aria-pressed={playing === language}
            disabled={silent}
            onClick={() => toggle(language)}
            className="flex min-h-11 items-center gap-2 rounded-md border border-line bg-sheet pr-4 pl-3 text-lg transition-colors hover:border-ink aria-pressed:border-red"
          >
            <Icon
              name={playing === language ? "stop" : "play"}
              className="size-4 text-red"
            />
            {LANGUAGE_NAMES[language]}
          </button>
        ))}
      </div>
    </div>
  );
}
