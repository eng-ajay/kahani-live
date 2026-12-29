import Image from "next/image";
import type { Language } from "@/lib/sarvam";
import { LANGUAGE_NAMES, type Ending, type Newspaper } from "@/lib/story";
import { useModal } from "./use-modal";

/** Who is in the photo, for each way that the story can end. */
const PHOTOS: Record<Ending, string> = {
  solved: "Inspector Rao and Meera, with the red bag between them",
  no_proof: "Meera smiles, free to go",
  wrong_person: "Chotu, arrested for something he did not do",
  last_stop: "Inspector Rao, angry, on the last train",
};

/** The picture of the case, printed in dots like a real paper. */
function Photo({ ending }: { ending: Ending }) {
  return (
    <div className="press-photo border border-print">
      <Image
        src={`/scene/paper-${ending}.webp`}
        alt={PHOTOS[ending]}
        width={1000}
        height={629}
        unoptimized
        className="press-ink block w-full"
      />
    </div>
  );
}

export type PaperState = "" | "writing" | "failed" | "busy";

/** Tomorrow's newspaper about this case, written by our Cowork reporter. */
export function FrontPage({
  paper,
  language,
  state,
  onLanguage,
  ending,
  stamp,
  open,
  onClose,
  onAgain,
}: {
  paper: Newspaper;
  language: Language;
  /** The reporter writes it in another language, or could not. */
  state: PaperState;
  onLanguage: (language: Language) => void;
  ending: Ending;
  /** What the rubber stamp says. */
  stamp: string;
  open: boolean;
  onClose: () => void;
  onAgain: () => void;
}) {
  const dialog = useModal(open);

  return (
    <dialog ref={dialog} onClose={onClose} className="stall">
      <div className="stall-table">
        <div className="mx-auto max-w-[74rem] px-3 py-4 sm:px-8 sm:py-6">
          <article
            lang={language}
            aria-label="Tomorrow's newspaper"
            className="paper w-full bg-news px-4 py-5 font-press text-print sm:px-10 sm:py-6"
          >
            <header lang="en">
              <div className="flex items-center justify-between gap-4">
                <p className="hidden w-36 border border-print px-2 py-1 text-center text-sm leading-tight md:block">
                  Every case,
                  <br />
                  the next morning
                </p>
                <h2 className="flex-1 text-center font-display text-[clamp(1.9rem,5vw,4rem)] whitespace-nowrap leading-none">
                  The Virar Local Times
                </h2>
                <p className="hidden w-36 border border-print px-2 py-1 text-center text-sm leading-tight md:block">
                  Late city edition
                  <br />
                  One cutting chai
                </p>
              </div>
              <p className="mt-3 flex justify-between gap-4 border-y-2 border-print py-1 text-sm">
                <span>Virar, Mumbai</span>
                <span className="hidden sm:inline">Morning edition</span>
                <span>Front page</span>
              </p>
            </header>

            {/* Another language is another page, so it turns. */}
            <div key={language} className="paper-page">
              <h3 className="mt-4 text-center font-display text-[clamp(1.9rem,4vw,3.25rem)] leading-[1.12] font-bold text-balance">
                {paper.headline}
              </h3>
              <p className="mx-auto mt-2 max-w-[80ch] text-center text-lg leading-snug text-balance sm:text-xl">
                {paper.subhead}
              </p>

              <div className="mt-5 grid gap-7 lg:grid-cols-[minmax(0,2.3fr)_minmax(0,1fr)]">
                <div>
                  <div className="relative">
                    <Photo ending={ending} />
                    <p lang="en" className="paper-stamp">
                      {stamp}
                    </p>
                  </div>
                  <div className="mt-5 gap-7 leading-relaxed sm:columns-2 [&>p+p]:mt-3">
                    {paper.story.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </div>
                <aside className="flex flex-col gap-6 border-print/40 lg:border-l lg:pl-7">
                  <blockquote className="border-y-2 border-print py-4 text-2xl leading-snug">
                    “{paper.quote}”
                    <footer className="mt-2 text-base">{paper.quote_by}</footer>
                  </blockquote>
                  <section>
                    <h4 className="text-xl leading-snug font-semibold">
                      {paper.brief_title}
                    </h4>
                    <p className="mt-1 leading-relaxed">{paper.brief}</p>
                  </section>
                  <section className="border-4 border-double border-print p-4 text-center">
                    <h4 className="text-sm font-semibold">Small ads</h4>
                    <p className="mt-1 leading-relaxed">{paper.advert}</p>
                  </section>
                </aside>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div className="stall-bar">
        <label className="flex min-h-12 items-center gap-3 font-medium text-white">
          <span role="status">
            {state === "writing"
              ? "Writing it again…"
              : state === "failed"
                ? "That did not work. Try again"
                : state === "busy"
                  ? "Too many papers. Try again in a few minutes"
                  : "Read it in"}
          </span>
          <select
            value={language}
            disabled={state === "writing"}
            onChange={(event) => onLanguage(event.target.value as Language)}
            className="names min-h-12 rounded-md border border-white/60 bg-sheet px-3 text-lg text-ink"
          >
            {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onAgain}
          className="min-h-12 rounded-md bg-board px-6 text-lg font-semibold text-paper transition-colors hover:bg-white"
        >
          Play again
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-12 rounded-md border border-white/60 px-5 font-medium text-white transition-colors hover:bg-white/15 max-sm:hidden"
        >
          Print or save
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-12 rounded-md border border-white/60 px-5 font-medium text-white transition-colors hover:bg-white/15"
        >
          Back to the train
        </button>
      </div>
    </dialog>
  );
}
