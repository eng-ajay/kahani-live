import { CLUES, CLUE_TEXT, LEADS, PROOF, type Clue } from "@/lib/story";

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
  onLook,
}: {
  clues: Clue[];
  /** How many the player can still ask. */
  questions: number;
  /** The player wants to see a clue in the coach again. */
  onLook: (clue: Clue) => void;
}) {
  return (
    <section
      aria-label="Clues"
      className="hud-touch hud-panel w-full p-2.5 lg:w-72 lg:p-4"
    >
      <div className="flex items-baseline justify-between gap-4 text-sm lg:text-base">
        <h2 className="font-semibold">
          Clues {clues.length} of {CLUES.length}
        </h2>
        <p className="text-soft">
          <strong className="font-semibold text-ink tabular-nums">
            {questions}
          </strong>{" "}
          {questions === 1 ? "question" : "questions"} left
        </p>
      </div>
      <ul
        className={`mt-1.5 grid grid-cols-3 gap-2 lg:grid-cols-1 ${clues.length ? "" : "max-lg:hidden"}`}
      >
        {CLUES.map((clue) => (
          <li key={clue}>
            {clues.includes(clue) ? (
              <button
                type="button"
                onClick={() => onLook(clue)}
                className={`clue-card arrive flex w-full items-center gap-2 px-2 py-1.5 text-left text-print lg:gap-3 lg:p-2.5 ${TINT[clue]}`}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 72 56"
                  className="w-8 shrink-0 max-sm:hidden lg:w-12"
                >
                  {DRAWINGS[clue]}
                </svg>
                <span className="min-w-0">
                  <span className="block text-sm leading-tight font-semibold lg:text-base lg:leading-tight">
                    {CLUE_TEXT[clue].title}
                  </span>
                  <span className="clue-detail mt-0.5 hidden text-sm leading-snug text-print/75 lg:block">
                    {CLUE_TEXT[clue].detail}
                  </span>
                </span>
              </button>
            ) : (
              <p className="clue-slot grid min-h-10 place-items-center px-3 text-center text-sm leading-tight text-soft lg:min-h-13 lg:justify-items-start lg:text-left">
                <span className="lg:hidden">Not found yet</span>
                <span className="max-lg:hidden">{LEADS[clue]}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-soft max-lg:hidden">
        {clues.length < PROOF
          ? `Find ${PROOF}, then name the thief.`
          : "Enough proof. Name the thief."}
      </p>
    </section>
  );
}

/** A phone shows the newest note only. */
export function Notebook({ notes }: { notes: string[] }) {
  return (
    <section
      aria-label="Notebook"
      className="hud-touch hud-panel mt-2 w-full min-w-0 px-2.5 py-2 lg:mt-3 lg:w-72 lg:p-4"
    >
      <h2 className="text-sm font-semibold lg:text-base">Your notes</h2>
      <ul className="lg:mt-1">
        {notes.map((note, index) => (
          <li
            key={index}
            className="hidden truncate border-b border-line py-1 text-soft last:block lg:block lg:whitespace-normal"
          >
            {note}
          </li>
        ))}
      </ul>
    </section>
  );
}
