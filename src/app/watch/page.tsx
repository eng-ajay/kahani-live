import type { Metadata } from "next";
import Link from "next/link";
import { DemoVideo } from "@/components/demo-video";
import { REPO } from "@/lib/links";

export const metadata: Metadata = {
  title: "Watch Kahani Live: one mystery, four languages",
  description:
    "The whole game in 2 minutes 49 seconds: talk to the suspects, change the language, name the thief.",
};

export default function Watch() {
  return (
    <div className="flex min-h-dvh flex-col bg-ink text-paper">
      <main className="mx-auto flex w-full max-w-[min(76rem,130vh)] flex-1 flex-col justify-center px-4 py-8 sm:px-8">
        <h1>
          <Link href="/" className="inline-flex items-baseline gap-2">
            <span lang="hi" className="font-display text-4xl leading-snug">
              कहानी
            </span>
            <span className="font-press text-3xl text-board italic">Live</span>
          </Link>
        </h1>
        <p className="mt-1 mb-5 text-xl text-fold">
          Recorded in the real app. The story starts in English and goes on in
          Hindi, Tamil and Kannada.
        </p>
        <DemoVideo />
        <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4 text-lg">
          <Link
            href="/play"
            className="flex min-h-12 items-center rounded-md bg-red px-6 font-semibold text-sheet transition-colors hover:bg-red-deep"
          >
            Play it yourself
          </Link>
          <a
            href={REPO}
            className="underline decoration-soft underline-offset-4 hover:decoration-board"
          >
            The code on GitHub
          </a>
        </div>
      </main>
    </div>
  );
}
