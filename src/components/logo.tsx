"use client";

import Link from "next/link";
import { BACK } from "./page-slide";

/** The name of the game, which is also the way home. */
export function Logo({ onLeave }: { onLeave?: () => void }) {
  return (
    <Link
      href="/"
      transitionTypes={BACK}
      onNavigate={(event) => {
        if (!onLeave) return;
        event.preventDefault();
        onLeave();
      }}
      className="flex min-h-11 shrink-0 items-center gap-1.5 font-display text-2xl leading-none whitespace-nowrap lg:text-3xl"
    >
      <span lang="hi" className="pt-[0.12em]">
        कहानी
      </span>{" "}
      <span className="font-press text-xl text-flame italic lg:text-2xl">
        Live
      </span>
    </Link>
  );
}
