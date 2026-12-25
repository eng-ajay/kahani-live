import { Figure, type FigureId } from "./figures";

/**
 * The room, the lantern, the people and their shadows, as one SVG.
 *
 * Nothing here animates from React state. The light is driven by CSS
 * variables on the theme root: --v (voice loudness), --f (flame flicker),
 * and the emotion of the line (see blackout.css).
 */

export type Layout = {
  width: number;
  height: number;
  /** x of the lantern. */
  lantern: number;
  /** y where wall meets floor. */
  floor: number;
  /** Size of people and props. */
  scale: number;
  /** Left edge of each person's 200-wide box. */
  slots: Record<FigureId, number>;
};

export const WIDE: Layout = {
  width: 1600,
  height: 900,
  lantern: 800,
  floor: 612,
  scale: 1,
  slots: { hemlata: 338, haripada: 522, prabir: 892, nirmal: 1138 },
};

export const COMPACT: Layout = {
  width: 760,
  height: 640,
  lantern: 380,
  floor: 500,
  scale: 0.72,
  slots: { hemlata: 92, haripada: 196, prabir: 440, nirmal: 580 },
};

export type SceneProps = {
  layout: Layout;
  scene: string;
  present: FigureId[];
  speaker: string | null;
  /** Pale grains on the floor by the lantern. */
  rice: boolean;
};

const ORDER: FigureId[] = ["hemlata", "nirmal", "prabir", "haripada"];

function place(id: FigureId, layout: Layout) {
  const s = layout.scale;
  const x = layout.slots[id];
  const top = layout.floor + 28 * s - 490 * s;
  // People stand either side of the lantern and face it. Figures are drawn facing left.
  return x + 100 * s < layout.lantern
    ? `translate(${x + 200 * s} ${top}) scale(${-s} ${s})`
    : `translate(${x} ${top}) scale(${s})`;
}

export function Scene({ layout, scene, present, speaker, rice }: SceneProps) {
  const { width: W, height: H, lantern: L, floor: F, scale: S } = layout;
  const outdoors = scene === "veranda";
  const people = ORDER.filter((id) => present.includes(id));
  const origin = { transformOrigin: `${L}px ${F - 6}px` };
  const feet = F + 28 * S;

  return (
    <svg
      className="bk-scene"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="bk-wall" gradientUnits="userSpaceOnUse" cx={L} cy={F - 12} r={W * 0.58}>
          <stop offset="0" stopColor="#eaa650" />
          <stop offset=".16" stopColor="#c47a2c" />
          <stop offset=".38" stopColor="#7a4018" />
          <stop offset=".66" stopColor="#2e170a" />
          <stop offset="1" stopColor="#0b0604" />
        </radialGradient>
        <radialGradient
          id="bk-pool"
          gradientUnits="userSpaceOnUse"
          cx={L}
          cy={F + 30}
          r={W * 0.36}
          gradientTransform={`translate(0 ${(F + 30) * 0.8}) scale(1 .2)`}
        >
          <stop offset="0" stopColor="#d98d3a" stopOpacity=".95" />
          <stop offset=".35" stopColor="#7d4318" stopOpacity=".6" />
          <stop offset="1" stopColor="#0a0503" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bk-halo">
          <stop offset="0" stopColor="#fff6d8" />
          <stop offset=".1" stopColor="#ffd083" stopOpacity=".85" />
          <stop offset=".45" stopColor="#f09a3a" stopOpacity=".26" />
          <stop offset="1" stopColor="#e08a30" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bk-glass" cx=".5" cy=".62" r=".6">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset=".45" stopColor="#ffe6a8" />
          <stop offset="1" stopColor="#f0a03c" />
        </radialGradient>
        <linearGradient id="bk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#27303c" />
          <stop offset=".5" stopColor="#66788a" />
          <stop offset=".82" stopColor="#b3b7b4" />
          <stop offset="1" stopColor="#e6d3b0" />
        </linearGradient>
        {/* Light on a body, in the figure's own 200-wide box. Figures face left, so the left is lit. */}
        <linearGradient id="bk-lit" gradientUnits="userSpaceOnUse" x1="24" y1="0" x2="150" y2="0">
          <stop offset="0" className="bk-lit-0" />
          <stop offset=".22" className="bk-lit-1" />
          <stop offset=".6" className="bk-lit-2" />
          <stop offset="1" className="bk-lit-3" />
        </linearGradient>
        <linearGradient id="bk-dim" gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="150" y2="0">
          <stop offset="0" className="bk-dim-0" />
          <stop offset=".22" className="bk-dim-1" />
          <stop offset=".62" className="bk-dim-2" />
          <stop offset="1" className="bk-dim-3" />
        </linearGradient>
        <filter id="bk-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={5 * S} />
        </filter>
        <filter id="bk-softer" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={14 * S} />
        </filter>
        <filter id="bk-plaster">
          <feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="3" seed="9" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.3" />
        </filter>
        <filter id="bk-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 -.12" />
        </filter>
        <clipPath id="bk-wallclip">
          <rect x="0" y="0" width={W} height={F} />
        </clipPath>
      </defs>

      {outdoors ? (
        <Veranda layout={layout} />
      ) : (
        <>
          <rect width={W} height={F} fill="url(#bk-wall)" />
          <rect width={W} height={F} filter="url(#bk-plaster)" opacity=".5" />
          <Room layout={layout} scene={scene} />

          {/* Shadows the lantern throws on the wall. The speaker's is the big one. */}
          <g clipPath="url(#bk-wallclip)" fill="#070302" stroke="#070302">
            {people.map((id) => (
              <g key={id} className="bk-shake" data-speaking={speaker === id}>
                <g className="bk-shadow" data-speaking={speaker === id} style={origin}>
                  <g className="bk-voice" style={origin}>
                    <g transform={place(id, layout)}>
                      <Figure id={id} />
                    </g>
                  </g>
                </g>
              </g>
            ))}
          </g>

          <rect y={F} width={W} height={H - F} fill="#080504" />
          <rect y={F} width={W} height={H - F} fill="url(#bk-pool)" className="bk-pool" />
          <rect y={F - 6} width={W} height={7 * S} fill="#150b06" />
        </>
      )}

      {/* Where feet meet the floor. */}
      <g fill="#030201" opacity=".7" filter="url(#bk-soft)">
        {people.map((id) => (
          <ellipse key={id} cx={layout.slots[id] + 100 * S} cy={feet + 2} rx={74 * S} ry={8 * S} />
        ))}
      </g>

      {people.map((id) => (
        <g key={id} className="bk-person" data-speaking={speaker === id}>
          <g className="bk-shake" data-speaking={speaker === id}>
            <g transform={place(id, layout)}>
              <g fill="url(#bk-dim)" stroke="url(#bk-dim)">
                <Figure id={id} />
              </g>
              <g className="bk-lit" fill="url(#bk-lit)" stroke="url(#bk-lit)">
                <Figure id={id} />
              </g>
              {/* the lantern catches the doctor's round spectacles */}
              {id === "nirmal" && !outdoors && (
                <circle className="bk-glint" cx="97" cy="109" r="4.2" fill="#ffd58a" fillOpacity=".35" stroke="#ffd58a" strokeWidth="1.2" />
              )}
            </g>
          </g>
        </g>
      ))}

      {rice && !outdoors && <Rice x={L - 96 * S} y={feet + 16 * S} scale={S} />}

      {!outdoors && (
        <g className="bk-lantern">
          <circle className="bk-halo" cx={L} cy={F - 46 * S} r={300 * S} fill="url(#bk-halo)" />
          <g transform={`translate(${L} ${feet + 2}) scale(${S})`}>
            <Lantern />
          </g>
        </g>
      )}

      <rect className="bk-flare" width={W} height={H} fill="#ffb95e" />
      <rect className="bk-dawn" width={W} height={H} fill="#7f93aa" />
      <rect className="bk-flicker" width={W} height={H} fill="#040201" />
      <rect className="bk-dark" width={W} height={H} fill="#040201" />
      <rect className="bk-grain" width={W} height={H} filter="url(#bk-grain)" />
    </svg>
  );
}

/** A hurricane lantern, base on y = 0. */
function Lantern() {
  return (
    <g>
      {/* wire handle and the two side tubes of the frame */}
      <path d="M-25 -30 C-52 -84 -24 -128 0 -128 C24 -128 52 -84 25 -30" fill="none" stroke="#1c0f07" strokeWidth="3" />
      <path d="M-25 -22 L-25 -86 C-25 -96 -14 -100 -9 -100 M25 -22 L25 -86 C25 -96 14 -100 9 -100" fill="none" stroke="#1c0f07" strokeWidth="5" strokeLinecap="round" />
      {/* glass globe */}
      <path d="M-11 -30 C-27 -42 -25 -74 -11 -90 L11 -90 C25 -74 27 -42 11 -30 Z" fill="url(#bk-glass)" />
      <path className="bk-flame" d="M0 -38 C-9 -46 -6 -60 0 -72 C6 -60 9 -46 0 -38 Z" fill="#fffdf2" />
      <path d="M-11 -30 C-27 -42 -25 -74 -11 -90 L11 -90 C25 -74 27 -42 11 -30 Z" fill="none" stroke="#3a1f0c" strokeWidth="1.5" />
      <path d="M-18 -52 H18 M-17 -70 H17" stroke="#2a1608" strokeWidth="1.5" opacity=".7" />
      {/* cap and chimney */}
      <path d="M-14 -100 H14 L11 -90 H-11 Z M-8 -108 H8 V-100 H-8 Z M-12 -112 H12 V-108 H-12 Z" fill="#1c0f07" />
      {/* burner and tank */}
      <path d="M-13 -30 H13 V-22 H-13 Z" fill="#241308" />
      <path d="M-30 0 C-34 -10 -30 -22 -22 -22 H22 C30 -22 34 -10 30 0 Z" fill="#1c0f07" />
      <path d="M-27 -15 C-12 -19 12 -19 27 -15" fill="none" stroke="#8a5220" strokeWidth="1.5" opacity=".8" />
    </g>
  );
}

/** A handful of rice, fallen in the lantern light. */
function Rice({ x, y, scale }: { x: number; y: number; scale: number }) {
  const grains = Array.from({ length: 26 }, (_, i) => {
    // A fixed scatter, so server and client draw the same grains.
    const a = Math.sin(i * 12.9898) * 43758.5453;
    const b = Math.sin(i * 78.233) * 12543.123;
    const rx = a - Math.floor(a);
    const ry = b - Math.floor(b);
    return {
      x: Math.round((rx - 0.5) * 120 * (1 - ry * 0.4)),
      y: Math.round(ry * 26),
      turn: Math.round(rx * 180),
      delay: Math.round(ry * 900 + rx * 500),
    };
  });
  return (
    <g className="bk-rice" transform={`translate(${x} ${y}) scale(${scale})`}>
      {grains.map((g, i) => (
        <g key={i} transform={`translate(${g.x} ${g.y})`}>
          <ellipse
            rx="5.2"
            ry="1.9"
            transform={`rotate(${g.turn})`}
            fill="#fff4d6"
            style={{ animationDelay: `${g.delay}ms` }}
          />
        </g>
      ))}
    </g>
  );
}

function Window({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-14" y="-14" width="278" height="372" fill="#170c06" />
      <rect width="250" height="344" fill="#0a0705" />
      {/* black paper, pasted in overlapping sheets, with strips of tape */}
      <path d="M0 118 L250 108 M0 232 L250 240 M118 0 L126 344" stroke="#17100a" strokeWidth="3" />
      <path className="bk-leak" d="M1 1 H249 V343 H1 Z M118 0 L126 344" fill="none" strokeWidth="1.5" />
      <path d="M10 10 L240 334 M240 10 L10 334" stroke="#2c1a0e" strokeWidth="7" opacity=".85" />
      <rect x="-22" y="344" width="294" height="16" fill="#1d0f07" />
    </g>
  );
}

function Room({ layout, scene }: { layout: Layout; scene: string }) {
  const { width: W, floor: F, scale: S } = layout;
  if (scene === "kitchen_yard") {
    return (
      <g>
        {/* a small barred vent, a line of washing, a tin trunk and a cold clay stove */}
        <g transform={`translate(${W * 0.1} ${F * 0.16}) scale(${S})`}>
          <rect width="120" height="86" fill="#0a0705" stroke="#170c06" strokeWidth="10" />
          <path d="M30 0 V86 M60 0 V86 M90 0 V86" stroke="#170c06" strokeWidth="7" />
        </g>
        <path d={`M${W * 0.52} ${F * 0.2} Q${W * 0.76} ${F * 0.3} ${W} ${F * 0.19}`} fill="none" stroke="#1a0e07" strokeWidth={2.5 * S} />
        <path
          transform={`translate(${W * 0.72} ${F * 0.265}) scale(${S})`}
          d="M0 0 C30 6 70 6 104 -4 L100 150 C70 144 40 156 8 148 Z"
          fill="#1a0e07"
          opacity=".8"
        />
        <g transform={`translate(${W * 0.86} ${F + 8 * S}) scale(${S})`} fill="#120905">
          <path d="M0 0 V-78 Q0 -86 8 -86 H152 Q160 -86 160 -78 V0 Z" />
          <path d="M0 -58 H160 M42 -86 V0 M118 -86 V0" stroke="#3a1f0c" strokeWidth="3" fill="none" />
        </g>
        <g transform={`translate(${W * 0.035} ${F + 10 * S}) scale(${S})`} fill="#120905">
          <path d="M0 0 C-2 -46 22 -70 60 -70 C98 -70 122 -46 120 0 Z" />
          <path d="M40 0 C40 -26 80 -26 80 0 Z" fill="#050302" />
        </g>
      </g>
    );
  }

  return (
    <g>
      <Window x={W * 0.075} y={F * 0.11} scale={S} />
      {scene === "study" ? (
        // bookcase and account books
        <g transform={`translate(${W * 0.855} ${F}) scale(${S})`}>
          <rect x="0" y="-520" width="230" height="520" fill="#120905" />
          {[-420, -310, -200, -90].map((shelf, row) => (
            <g key={shelf}>
              <rect x="10" y={shelf} width="210" height="6" fill="#2a1508" />
              {Array.from({ length: 9 }, (_, i) => {
                const h = 62 + ((i * 37 + row * 23) % 30);
                return <rect key={i} x={16 + i * 22} y={shelf - h} width={15 + ((i + row) % 3) * 2} height={h} fill={i % 2 ? "#241208" : "#1b0d06"} />;
              })}
            </g>
          ))}
        </g>
      ) : (
        // wall clock, and a gramophone under a dust sheet
        <>
          <g transform={`translate(${W * 0.84} ${F * 0.24}) scale(${S})`}>
            <path d="M-34 -52 L0 -74 L34 -52 V70 H-34 Z" fill="#1c0e06" />
            <circle cy="-8" r="26" fill="#3a2010" />
            <path d="M0 -8 V-26 M0 -8 L13 0" stroke="#0d0603" strokeWidth="3" strokeLinecap="round" />
            <g className="bk-pendulum">
              <path d="M0 22 V92" stroke="#0d0603" strokeWidth="3" />
              <circle cy="98" r="11" fill="#6b3d16" />
            </g>
          </g>
          <path
            transform={`translate(${W * 0.9} ${F + 8 * S}) scale(${S})`}
            d="M-10 0 C-4 -70 10 -118 34 -124 C50 -160 78 -214 118 -228 C128 -206 110 -168 92 -132 C120 -122 136 -70 144 0 Z"
            fill="#150b06"
          />
        </>
      )}
    </g>
  );
}

/** Dawn, outside. The rain has stopped and nobody needs the lantern. */
function Veranda({ layout }: { layout: Layout }) {
  const { width: W, height: H, floor: F, scale: S } = layout;
  const rail = F - 96 * S;
  // Two rows of rooftops: a far one in the haze, a near one.
  const row = (count: number, seed: number, tall: number) =>
    Array.from({ length: count }, (_, i) => {
      const n = Math.sin((i + 1) * seed) * 43758.5453;
      const r = n - Math.floor(n);
      return { x: (W / count) * i - 6, w: W / count + 8, h: (tall * (0.35 + r * 0.65)) * S, tank: r > 0.62 };
    });
  return (
    <g>
      <rect width={W} height={F} fill="url(#bk-sky)" />
      <g fill="#8794a0" opacity=".75">
        {row(17, 7.13, 70).map((r, i) => (
          <rect key={i} x={r.x} y={rail - 40 * S - r.h} width={r.w} height={r.h + 60 * S} />
        ))}
      </g>
      <g fill="#4b5661">
        {row(11, 3.71, 86).map((r, i) => (
          <g key={i}>
            <rect x={r.x} y={rail - r.h} width={r.w} height={r.h + 8} />
            {r.tank && <rect x={r.x + r.w * 0.3} y={rail - r.h - 22 * S} width={30 * S} height={22 * S} />}
          </g>
        ))}
      </g>
      {/* crows on the wing */}
      <g fill="none" stroke="#252a30" strokeWidth={2.4 * S} strokeLinecap="round">
        {[
          [0.3, 0.2],
          [0.34, 0.15],
          [0.39, 0.22],
          [0.63, 0.12],
        ].map(([cx, cy], i) => (
          <path key={i} d={`M${W * cx - 12 * S} ${F * cy} q${6 * S} ${-8 * S} ${12 * S} 0 q${6 * S} ${-8 * S} ${12 * S} 0`} />
        ))}
      </g>
      {/* balustrade and pillars */}
      <g fill="#14171b">
        <rect x="0" y={rail} width={W} height={12 * S} />
        {Array.from({ length: Math.ceil(W / (44 * S)) }, (_, i) => (
          <rect key={i} x={i * 44 * S + 12 * S} y={rail} width={12 * S} height={F - rail} rx={5 * S} />
        ))}
        <rect x="0" y={F - 14 * S} width={W} height={14 * S} />
        {[0.03, 0.9].map((at) => (
          <g key={at}>
            <rect x={W * at} y="0" width={86 * S} height={F} />
            <rect x={W * at - 14 * S} y={F * 0.1} width={114 * S} height={20 * S} />
          </g>
        ))}
      </g>
      {/* the floor is still wet */}
      <rect y={F} width={W} height={H - F} fill="#0c0e11" />
      <rect y={F} width={W} height={70 * S} fill="url(#bk-sky)" opacity=".16" />
      <rect y={F} width={W} height={3 * S} fill="#8794a0" opacity=".5" />
    </g>
  );
}
