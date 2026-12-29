import type { Language } from "@/lib/sarvam";
import { CLUES, CLUE_TEXT, IDEAS, LEADS, PROOF, type Clue } from "@/lib/story";

/** The things on the detective's tray, in a 72 x 56 box. */
const DRAWINGS: Record<Clue, React.ReactNode> = {
  torn_ticket: (
    <g transform="rotate(-7 36 28)">
      <path
        d="M6 12H52L47 18L53 24L47 30L52 36L48 44H6Z"
        fill="#f3dfae"
        stroke="#17203f"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M6 12H52L48.5 17H6Z" fill="#b02c16" />
      <path
        d="M13 24H36M13 30H30"
        stroke="#17203f"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M13 38H18M22 38H24M28 38H34" stroke="#17203f" strokeWidth="3" />
      <path
        d="M60 16L66 18M59 28L66 28M60 40L66 38"
        stroke="#8a7a4c"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  ),
  red_thread: (
    <g fill="none" strokeLinecap="round">
      <path
        d="M8 40C16 10 30 8 32 24C34 42 18 46 20 32C22 14 46 8 50 24C54 40 38 48 40 34C42 22 56 20 65 14"
        stroke="#d3230f"
        strokeWidth="4"
      />
      <path d="M65 14L69 10M65 14L70 16" stroke="#d3230f" strokeWidth="2" />
    </g>
  ),
  wrong_time: (
    <g>
      <path
        d="M8 14H34V34H8Z"
        transform="rotate(-6 21 24)"
        fill="#ffc52e"
        stroke="#17203f"
        strokeWidth="2"
      />
      <path
        d="M38 22H64V42H38Z"
        transform="rotate(5 51 32)"
        fill="#ffc52e"
        stroke="#17203f"
        strokeWidth="2"
      />
      <path
        d="M13 23L29 21.3M13 29L23 28M43 31L59 32.5M43 37L53 38"
        stroke="#17203f"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M30 48L42 10"
        stroke="#b02c16"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </g>
  ),
};

/** The colour of each card. */
const TINT: Record<Clue, string> = {
  torn_ticket: "bg-[#fff0c2]",
  red_thread: "bg-[#ffdfd6]",
  wrong_time: "bg-[#d9e6ff]",
};

export function Evidence({
  clues,
  questions,
  language,
  onAsk,
}: {
  clues: Clue[];
  /** How many the player can still ask. */
  questions: number;
  language: Language;
  /** Set when the player may want a question to ask. */
  onAsk?: (idea: string) => void;
}) {
  return (
    <section aria-label="Clues" className="min-w-0 flex-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm lg:text-base">
        <h2 className="font-semibold">
          Clues {clues.length} of {CLUES.length}
          <span className="ml-3 font-normal text-soft max-sm:hidden">
            {clues.length < PROOF
              ? `Find ${PROOF}, then name the thief`
              : "Enough proof. Name the thief"}
          </span>
        </h2>
        <p className="text-soft">
          <strong className="font-semibold text-ink">{questions}</strong>{" "}
          {questions === 1 ? "question" : "questions"} left
        </p>
      </div>
      <ul
        className={`mt-1 grid grid-cols-3 gap-2 lg:mt-2 lg:gap-4 ${clues.length ? "" : "max-lg:[@media(max-height:700px)]:hidden"}`}
      >
        {CLUES.map((clue) =>
          clues.includes(clue) ? (
            <li
              key={clue}
              className={`clue-card @container rounded-md border border-ink px-2 py-1 lg:p-3 ${TINT[clue]}`}
            >
              {/* The detail shows only where the card has room for it. */}
              <div className="flex items-center gap-2 @min-[11.5rem]:items-start @min-[11.5rem]:gap-3">
                <svg
                  aria-hidden
                  viewBox="0 0 72 56"
                  className="w-9 shrink-0 @min-[11.5rem]:w-14"
                >
                  {DRAWINGS[clue]}
                </svg>
                <div className="min-w-0">
                  <p className="text-sm leading-tight font-semibold lg:text-base lg:leading-tight">
                    {CLUE_TEXT[clue].title}
                  </p>
                  <p className="mt-1 hidden text-sm leading-snug text-soft @min-[11.5rem]:block">
                    {CLUE_TEXT[clue].detail}
                  </p>
                </div>
              </div>
            </li>
          ) : (
            <li
              key={clue}
              className="grid min-h-10 max-lg:[@media(max-height:700px)]:min-h-7 lg:min-h-24"
            >
              {onAsk && (
                <button
                  type="button"
                  onClick={() => onAsk(IDEAS[language][clue])}
                  className="flex flex-col justify-center gap-1 rounded-md border border-ink bg-board px-3 py-2 text-left leading-tight transition-colors hover:bg-ink hover:text-white max-lg:hidden"
                >
                  <span className="text-sm">Try asking</span>
                  <span lang={language} className="font-semibold">
                    {IDEAS[language][clue]}
                  </span>
                </button>
              )}
              <p
                className={`grid place-items-center rounded-md border border-dashed border-line px-2 text-center text-sm leading-tight text-soft ${onAsk ? "lg:hidden" : ""}`}
              >
                <span className="lg:hidden">Not found yet</span>
                <span className="max-lg:hidden">{LEADS[clue]}</span>
              </p>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

/** A phone shows the newest note only. A computer shows all while writing one. */
export function Notebook({ notes }: { notes: string[] }) {
  return (
    <section aria-label="Notebook" className="min-w-0">
      <h2 className="text-sm font-semibold lg:text-base">Your notes</h2>
      <ul className="lg:mt-1 lg:max-h-24 lg:overflow-y-auto">
        {notes.map((note, index) => (
          <li
            key={index}
            className="hidden truncate border-b border-line py-1 last:block lg:block lg:whitespace-normal"
          >
            {note}
          </li>
        ))}
      </ul>
    </section>
  );
}
