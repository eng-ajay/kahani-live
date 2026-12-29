import type { Metadata } from "next";
import Link from "next/link";
import { VoiceLab } from "./voice-lab";

export const metadata: Metadata = {
  title: "Voice Lab: Kahani Live",
  description: "Hear every character voice, and measure it.",
};

export default function Lab() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 lg:py-10">
      <Link href="/" className="font-display text-2xl leading-none">
        <span lang="hi">कहानी</span>{" "}
        <span className="font-press text-xl text-red italic">Live</span>
      </Link>
      <main className="mt-8">
        <h1 className="font-display text-5xl leading-tight">Voice Lab</h1>
        <p className="mt-3 max-w-[60ch] text-lg leading-relaxed text-soft">
          Pick a character, a language and a feeling. Bulbul says the line, we
          time how fast the sound starts, and then Saaras writes down what it
          heard, so you can see how clear the voice is.
        </p>
        <VoiceLab />
      </main>
    </div>
  );
}
