"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { Stage } from "@/components/stage";
import type { Cover } from "./camera";
import type { Coach, CoachState, Touched } from "./coach";

export type { Cover };

/** Set as soon as the code of the scene has loaded. */
let borrow: typeof import("./coach").borrow | undefined;

const useCalm = () => {
  const [calm] = useState(
    () =>
      typeof window !== "undefined" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  return calm;
};

/**
 * The 3D coach. A still picture of it is there at once. The scene loads behind
 * that picture when the page has nothing else to do, and then fades in. A
 * device without 3D gets the drawing.
 */
export function CoachView({
  state,
  mouth,
  cover,
  onTouch,
  optional = false,
  label,
  className = "",
}: {
  state: CoachState;
  /** How loud the voice is right now, from 0 to 1. */
  mouth?: React.RefObject<number>;
  /** The part of the picture that lies under the controls. */
  cover?: Cover;
  onTouch?: (thing: Touched) => void;
  /** The still picture is enough for people who save data. */
  optional?: boolean;
  label: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const coach = useRef<Coach>(null);
  const [look, setLook] = useState<"still" | "live" | "drawn">("still");
  const calm = useCalm();
  const latest = useRef({ state, cover, onTouch });
  useLayoutEffect(() => {
    latest.current = { state, cover, onTouch };
    coach.current?.set(state);
    coach.current?.resize(cover);
  });

  // Also runs when Next.js hides this page: a hidden scene must cost nothing.
  useLayoutEffect(() => {
    const parent = box.current;
    if (!parent) return;
    const { connection } = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    if (optional && connection?.saveData) return;

    // The files come at once. Only the work with them waits for a quiet moment.
    preload("/models/coach.glb", {
      as: "fetch",
      crossOrigin: "anonymous",
      fetchPriority: "low",
    });
    const code = import("./coach");
    code.catch(() => {}); // `load` reports it.

    let gone = false;
    const fail = () => {
      if (gone) return;
      coach.current = null;
      setLook("drawn");
    };
    const load = async () => {
      try {
        borrow ??= (await code).borrow;
        if (gone) return;
        const { state, cover } = latest.current;
        coach.current = borrow(
          {
            calm,
            mouth: () => mouth?.current ?? 0,
            onTouch: (thing) => latest.current.onTouch?.(thing),
            onReady: () => setLook("live"),
            onFail: fail,
          },
          state,
        );
        parent.append(coach.current.canvas);
        coach.current.show(cover);
      } catch {
        fail();
      }
    };
    // Safari has no idle callback.
    const hasIdle = "requestIdleCallback" in window;
    // Another page had the scene a moment ago: it goes on without a gap.
    if (borrow) void load();
    const idle = borrow
      ? 0
      : hasIdle
        ? requestIdleCallback(load, { timeout: 1200 })
        : setTimeout(load, 250);
    const size = new ResizeObserver(() => coach.current?.resize());
    size.observe(parent);
    return () => {
      gone = true;
      if (hasIdle) cancelIdleCallback(idle as number);
      else clearTimeout(idle);
      size.disconnect();
      coach.current?.park();
      coach.current = null;
      setLook("still");
    };
  }, [calm, mouth, optional]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      data-look={look}
      className={`coach ${className}`}
    >
      {look === "drawn" ? (
        <Stage
          asked={state.asked}
          speaker={state.speaker}
          moods={state.moods}
          still={state.still}
          thread
          label={label}
        />
      ) : (
        <picture>
          <source
            media="(max-aspect-ratio: 1/1)"
            srcSet="/scene/tall.webp"
            width={720}
            height={1385}
          />
          {/* The first thing on the page, so it loads before anything else. */}
          <img
            src="/scene/wide.webp"
            alt=""
            width={1600}
            height={900}
            fetchPriority="high"
            decoding="async"
            className="coach-still"
          />
        </picture>
      )}
    </div>
  );
}
