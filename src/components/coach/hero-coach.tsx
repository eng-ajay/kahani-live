"use client";

import { useSyncExternalStore, useState, ViewTransition } from "react";
import { OPENING_MOODS } from "@/components/stage";
import { CHARACTERS, type Character } from "@/lib/story";
import { CoachView } from "./coach-view";

const WIDE = "(min-width: 1024px)";
const LEFT = { top: 0, bottom: 0, left: 0.42 };
const BELOW = { top: 0.04, bottom: 0.5, left: 0 };

/** The coach on the first page. Tap somebody to look at them. */
export function HeroCoach({ className }: { className?: string }) {
  const [focus, setFocus] = useState<Character | null>(null);
  const isWide = useSyncExternalStore(
    (changed) => {
      const query = matchMedia(WIDE);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(WIDE).matches,
    () => true,
  );
  return (
    <ViewTransition name="carriage" share="carriage" default="none">
      <CoachView
        optional
        state={{
          asked: 0,
          speaker: null,
          moods: OPENING_MOODS,
          still: false,
          clues: [],
          fresh: null,
          suspect: null,
          focus,
          solved: false,
        }}
        cover={isWide ? LEFT : BELOW}
        onTouch={(thing) => {
          const person = CHARACTERS.find((id) => id === thing);
          if (person) setFocus(focus === person ? null : person);
        }}
        label="Inspector Rao, Meera and Chotu in the last coach of a night train"
        className={className}
      />
    </ViewTransition>
  );
}
