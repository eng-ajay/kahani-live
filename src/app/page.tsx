import Link from "next/link";
import { ViewTransition } from "react";
import { LedSign } from "@/components/sign";
import { NameStrip, OPENING_MOODS, Stage } from "@/components/stage";

const STEPS = [
  {
    hindi: "बोलिए",
    text: "Ask anyone anything, out loud, in any of 11 languages. Interrupt them if they lie.",
  },
  {
    hindi: "सुनिए",
    text: "Rao, Meera and Chotu each answer in a voice of their own, with feeling.",
  },
  {
    hindi: "चुनिए",
    text: "What you say decides who is arrested, and what tomorrow's newspaper prints.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[110rem] flex-col px-4 sm:px-8">
      <div className="flex pt-5">
        <LedSign
          words={[
            "शेवटची लोकल: विरार",
            "Last local: Virar",
            "फलाट क्रमांक ४",
            "Platform 4",
          ]}
        />
      </div>

      <main className="grid flex-1 items-center gap-10 py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <header>
          <h1>
            <span
              lang="hi"
              className="block pt-[0.12em] font-display text-[clamp(5rem,11.5vw,11rem)] leading-[0.95]"
            >
              कहानी
            </span>
            <span className="ml-1 block font-press text-[clamp(2.4rem,4.6vw,4.4rem)] leading-none text-red italic">
              Live
            </span>
          </h1>
          <p lang="hi" className="mt-7 text-3xl leading-snug xl:text-4xl">
            सिर्फ़ सुनिए मत। <span className="text-red">बोलिए।</span>
          </p>
          <p className="mt-4 max-w-[44ch] text-lg leading-relaxed text-soft">
            Audio dramas you talk to. You speak, the characters answer in their
            own voices, and the story turns on what you say.
          </p>
        </header>

        <Link
          href="/play"
          className="group block overflow-hidden rounded-md border border-ink bg-sheet"
        >
          <div className="stage-box aspect-[16/9] w-full overflow-hidden bg-leaf lg:max-h-[calc(100dvh-27rem)]">
            <ViewTransition name="carriage" share="carriage" default="none">
              <Stage
                moods={OPENING_MOODS}
                label="Inspector Rao, Meera and Chotu in the last coach of a night train"
              />
            </ViewTransition>
          </div>
          <NameStrip />
          <div className="p-5 sm:px-7 sm:py-5">
            <h2 className="font-display text-4xl leading-tight xl:text-5xl">
              The last local to Virar
            </h2>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
              <p className="max-w-[46ch] text-lg leading-snug text-soft">
                A red bag has vanished on the last train of the night. Somebody
                in this coach took it, and you have twelve stops to find out
                who.
              </p>
              <span className="flex min-h-12 items-center rounded-md bg-red px-6 text-lg font-semibold text-sheet transition-colors group-hover:bg-red-deep">
                Step into the story
              </span>
            </div>
          </div>
        </Link>
      </main>

      <footer className="border-t border-ink py-4">
        <ul className="grid gap-6 sm:grid-cols-3 lg:gap-14">
          {STEPS.map((step) => (
            <li key={step.hindi}>
              <p lang="hi" className="font-display text-3xl leading-snug">
                {step.hindi}
              </p>
              <p className="max-w-[40ch] leading-snug text-soft">{step.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex flex-wrap justify-between gap-x-8 gap-y-2 text-sm text-soft">
          <span>All voices are AI, made with Sarvam Bulbul.</span>
          <Link
            href="/lab"
            className="underline decoration-line underline-offset-4 hover:text-ink hover:decoration-red"
          >
            Voice Lab: hear and test every voice
          </Link>
        </p>
      </footer>
    </div>
  );
}
