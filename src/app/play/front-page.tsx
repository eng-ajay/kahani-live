import { useEffect, useRef } from "react";
import { Figure, type Mood, type Person } from "@/components/figures";
import type { Language } from "@/lib/sarvam";
import { LANGUAGE_NAMES, type Ending, type Newspaper } from "@/lib/story";

type Pose = { id: Person; mood: Mood; x: number; y: number; size: number };

/** Who is in the photo, for each way that the story can end. */
const PHOTOS: Record<Ending, { alt: string; poses: Pose[] }> = {
  solved: {
    alt: "Inspector Rao leads Meera away",
    poses: [
      { id: "meera", mood: "sad", x: 236, y: 66, size: 1.02 },
      { id: "rao", mood: "calm", x: -20, y: 20, size: 1.12 },
    ],
  },
  no_proof: {
    alt: "Meera walks away, and Inspector Rao looks on",
    poses: [
      { id: "rao", mood: "angry", x: -10, y: 84, size: 0.9 },
      { id: "meera", mood: "happy", x: 210, y: 24, size: 1.14 },
    ],
  },
  wrong_person: {
    alt: "Inspector Rao leads Chotu away",
    poses: [
      { id: "chotu", mood: "sad", x: 236, y: 70, size: 1 },
      { id: "rao", mood: "calm", x: -20, y: 20, size: 1.12 },
    ],
  },
  last_stop: {
    alt: "Inspector Rao alone at Virar station",
    poses: [{ id: "rao", mood: "angry", x: 120, y: 22, size: 1.12 }],
  },
};

/** The picture of the case, printed in dots like a real paper. */
function Photo({ ending }: { ending: Ending }) {
  const { alt, poses } = PHOTOS[ending];
  return (
    <svg
      viewBox="0 0 700 440"
      role="img"
      aria-label={alt}
      className="press-photo block w-full border border-print"
    >
      <defs>
        <pattern
          id="print-dots"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <circle cx="2.5" cy="2.5" r="1.25" fill="#1d140c" />
        </pattern>
      </defs>
      <g className="press-ink">
        <path d="M0 0H700V440H0Z" fill="#b9c6bd" />
        <path d="M0 0H700V54H0Z" fill="#8fa398" />
        <path d="M0 340H700V440H0Z" fill="#7d8a84" />
        <path d="M40 96H250V120H40ZM450 96H660V120H450Z" fill="#fff" />
        <path
          d="M20 54V340M350 54V340M680 54V340"
          stroke="#5c6b64"
          strokeWidth="14"
        />
        {poses.map(({ id, mood, x, y, size }) => (
          <g key={id} transform={`translate(${x} ${y}) scale(${size})`}>
            <Figure id={id} mood={mood} />
          </g>
        ))}
      </g>
      <path d="M0 0H700V440H0Z" fill="url(#print-dots)" opacity="0.28" />
    </svg>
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
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open) dialog.current?.close();
  }, [open]);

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
            className="min-h-12 rounded-md border border-white/60 bg-sheet px-3 text-lg text-ink"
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
          className="min-h-12 rounded-md bg-board px-6 text-lg font-semibold text-ink transition-colors hover:bg-white"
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
