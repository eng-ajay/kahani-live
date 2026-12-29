/** The carriage and the people in it. */
import { CAST, CHARACTERS, type Character } from "@/lib/story";
import { Figure, type Mood } from "./figures";
import { Scenery } from "./scenery";

const PLACES: Record<Character, { x: number; y: number; size: number }> = {
  rao: { x: 82, y: 118, size: 1.21 },
  meera: { x: 426, y: 162, size: 1.12 },
  chotu: { x: 766, y: 146, size: 1.16 },
};

/** How they look before anyone says a word. */
export const OPENING_MOODS: Partial<Record<Character, Mood>> = {
  meera: "fear",
  chotu: "happy",
};

const WINDOWS = [40, 440, 840];

function Luggage() {
  return (
    <g>
      <path d="M70 66H196V128H70Z" fill="#7a3b22" />
      <path d="M70 84H196M70 110H196" stroke="#5c2915" strokeWidth="5" />
      <path
        d="M112 66V54H154V66"
        stroke="#5c2915"
        strokeWidth="7"
        fill="none"
      />
      <path
        d="M262 128C250 84 276 62 312 62C350 62 374 86 362 128Z"
        fill="#d8c49a"
      />
      <path
        d="M296 64C300 50 326 50 330 64"
        stroke="#a98f5c"
        strokeWidth="8"
        fill="none"
      />
      <path
        d="M286 78C280 96 280 112 284 126M338 78C344 96 344 112 340 126"
        stroke="#b9a271"
        strokeWidth="4"
        fill="none"
      />
      <path d="M842 72H906V128H842Z" fill="#aab6b3" />
      <path d="M842 90H906M842 109H906" stroke="#7c8886" strokeWidth="4" />
      <path
        d="M852 72C852 50 896 50 896 72"
        stroke="#7c8886"
        strokeWidth="6"
        fill="none"
      />
      <path d="M1004 58H1130V128H1004Z" fill="#33478a" />
      <path d="M1004 78H1130" stroke="#263563" strokeWidth="5" />
      <path
        d="M1046 58V48H1090V58"
        stroke="#263563"
        strokeWidth="7"
        fill="none"
      />
    </g>
  );
}

export function Stage({
  asked = 0,
  speaker = null,
  moods = {},
  still = false,
  thread = false,
  label,
}: {
  asked?: number;
  speaker?: Character | null;
  moods?: Partial<Record<Character, Mood>>;
  /** The train stands: before the start and after the end. */
  still?: boolean;
  thread?: boolean;
  label: string;
}) {
  const speakerAt = speaker ? CHARACTERS.indexOf(speaker) : -1;
  return (
    <svg
      viewBox="0 0 1200 660"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
      className="stage"
      data-still={still || undefined}
      data-speaker={speaker ?? undefined}
    >
      <defs>
        <clipPath id="windows">
          {WINDOWS.map((x) => (
            <rect key={x} x={x} y="172" width="320" height="258" rx="20" />
          ))}
        </clipPath>
      </defs>

      <g className="stage-sway">
        <path d="M-40 -40H1240V700H-40Z" fill="#c3dacb" />
        <path d="M-40 -40H1240V34H-40Z" fill="#eef1e2" />
        <path d="M-40 34H1240" stroke="#9dbcab" strokeWidth="6" />
        {/* Panel seams and rivets */}
        <path d="M400 34V470M800 34V470" stroke="#a9c7b6" strokeWidth="5" />
        {[400, 800].flatMap((x) =>
          [60, 180, 300, 420].map((y) => (
            <circle
              key={`${x}${y}`}
              cx={x + 14}
              cy={y}
              r="3.5"
              fill="#9dbcab"
            />
          )),
        )}
        {/* Tube lights */}
        {[230, 830].map((x) => (
          <g key={x}>
            <rect
              x={x - 12}
              y="4"
              width="164"
              height="22"
              rx="6"
              fill="#c8d3c4"
            />
            <rect x={x} y="9" width="140" height="12" rx="6" fill="#fffef4" />
          </g>
        ))}
        {/* Caged fan */}
        <g transform="translate(600 40)">
          <circle r="46" fill="#dfe8d8" stroke="#8aa99a" strokeWidth="5" />
          <g className="stage-fan" fill="#6f8f80">
            {[0, 120, 240].map((turn) => (
              <path
                key={turn}
                transform={`rotate(${turn})`}
                d="M-6 -6C-18 -24 -10 -40 8 -38C16 -26 12 -12 4 -4Z"
              />
            ))}
          </g>
          <circle r="28" fill="none" stroke="#8aa99a" strokeWidth="3" />
          <circle r="8" fill="#8aa99a" />
        </g>

        <g className="stage-luggage">
          <Luggage />
        </g>
        <path d="M-40 134H1240" stroke="#7f948b" strokeWidth="9" />
        <path d="M-40 148H1240" stroke="#a4b7ae" strokeWidth="4" />

        {/* The night outside */}
        <g clipPath="url(#windows)">
          <Scenery asked={asked} still={still} />
        </g>
        {WINDOWS.map((x) => (
          <g key={x} fill="none">
            <path
              d={`M${x} 236H${x + 320}M${x} 300H${x + 320}M${x} 364H${x + 320}`}
              stroke="#8fa89c"
              strokeWidth="6"
            />
            <rect
              x={x}
              y="172"
              width="320"
              height="258"
              rx="20"
              stroke="#8fa89c"
              strokeWidth="12"
            />
            <rect
              x={x - 7}
              y="165"
              width="334"
              height="272"
              rx="26"
              stroke="#e3ecdd"
              strokeWidth="4"
            />
          </g>
        ))}

        {/* Slatted bench */}
        <path d="M-40 470H1240V700H-40Z" fill="#8a5a30" />
        {[470, 520, 570, 620].map((y) => (
          <path key={y} d={`M-40 ${y}H1240V${y + 41}H-40Z`} fill="#b57d47" />
        ))}
        <path d="M-40 474H1240" stroke="#cf9a63" strokeWidth="5" />

        {/* Hand straps */}
        {[62, 402, 798, 1138].map((x, n) => (
          <g key={x} transform={`translate(${x} 146)`}>
            <g
              className="stage-strap"
              style={{ animationDelay: `${n * -0.37}s` }}
            >
              <path d="M0 0V54" stroke="#6b4a2c" strokeWidth="9" />
              <path
                d="M0 54L-24 96H24Z"
                fill="none"
                stroke="#f4efdc"
                strokeWidth="9"
                strokeLinejoin="round"
              />
            </g>
          </g>
        ))}
        {/* The light of a platform falls into the carriage. */}
        <path
          className="stage-glow"
          d="M-40 -40H1240V700H-40Z"
          fill="#ffe08a"
        />
      </g>

      {CHARACTERS.map((id, index) => {
        const { x, y, size } = PLACES[id];
        const gaze =
          speakerAt < 0 || speakerAt === index
            ? 0
            : Math.sign(speakerAt - index);
        return (
          <g key={id} transform={`translate(${x} ${y}) scale(${size})`}>
            <g className="stage-lean">
              <g
                className="stage-person"
                data-quiet={(speaker !== null && speaker !== id) || undefined}
                style={{ "--gaze": gaze } as React.CSSProperties}
              >
                <Figure
                  id={id}
                  mood={moods[id]}
                  speaking={speaker === id}
                  thread={thread}
                />
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** Under the picture, so that a name never covers anybody. */
export function NameStrip({ speaker = null }: { speaker?: Character | null }) {
  return (
    <ul className="relative h-9 border-t border-ink bg-ink max-lg:hidden">
      {CHARACTERS.map((id, index) => (
        <li
          key={id}
          data-speaking={speaker === id || undefined}
          className="absolute top-1/2 -translate-1/2 rounded-sm px-3 pt-0.5 leading-snug font-semibold whitespace-nowrap text-white transition-colors data-speaking:bg-board data-speaking:text-ink"
          style={{ left: ["23%", "50.5%", "79.5%"][index] }}
        >
          {CAST[id].name}
        </li>
      ))}
    </ul>
  );
}
