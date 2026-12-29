"use client";

/** The night outside the windows. The train really stops at each station. */
import { useEffect, useRef } from "react";
import { STATIONS } from "@/lib/story";
import { MARATHI } from "./sign";

/** Speed between stations, in drawing units a second. */
const CRUISE = 620;
const BRAKE_SECONDS = 4;
const HOLD_SECONDS = 2.4;
const START_SECONDS = 3.5;
const BRAKE_WAY = (CRUISE * BRAKE_SECONDS) / 2;

/** One stretch of the city, drawn twice so that it can loop. */
function City({ near = false }: { near?: boolean }) {
  const blocks = [
    [0, 90],
    [96, 150],
    [170, 70],
    [260, 190],
    [330, 120],
    [430, 60],
    [500, 160],
    [580, 100],
    [690, 210],
    [760, 130],
    [850, 80],
    [930, 170],
    [1020, 110],
    [1120, 145],
  ];
  return [0, 1200].map((shift) => (
    <g key={shift} transform={`translate(${shift})`}>
      {blocks.map(([x, tall], n) => {
        const height = near ? tall * 0.75 : tall + 34;
        return (
          <g key={x} transform={`translate(${x} ${430 - height})`}>
            <path
              d={`M0 0H${62 + (n % 3) * 10}V${height}H0Z`}
              fill={near ? (n % 2 ? "#182040" : "#141b38") : "#2c3767"}
            />
            {[0, 1, 2, 3, 4, 5].map((light) =>
              (n * 7 + light * 5) % 4 < (near ? 2 : 1) &&
              18 + light * 26 < height ? (
                <path
                  key={light}
                  d={`M${12 + ((n + light) % 3) * 17} ${14 + light * 26}h9v11h-9z`}
                  fill={
                    near ? ((n + light) % 3 ? "#ffc52e" : "#ffe6a3") : "#a9905c"
                  }
                />
              ) : null,
            )}
          </g>
        );
      })}
    </g>
  ));
}

function Waiting({ x, colour }: { x: number; colour: string }) {
  return (
    <g transform={`translate(${x} 0)`} fill={colour}>
      <circle cy="276" r="15" />
      <path d="M-24 372C-26 318 -18 296 0 296C18 296 26 318 24 372Z" />
    </g>
  );
}

/** A platform. Where the train halts, x is the same as in the carriage. */
function Platform({ asked }: { asked: number }) {
  return (
    <g>
      <path d="M-80 168H1290V440H-80Z" fill="#4c6a94" />
      <path d="M-80 168H1290V192H-80Z" fill="#dfe7e4" />
      {[-20, 380, 780, 1180].map((x) => (
        <g key={x}>
          <path d={`M${x} 192H${x + 26}V400H${x}Z`} fill="#c8321a" />
          <path d={`M${x} 330H${x + 26}V400H${x}Z`} fill="#f5f2e6" />
          <path d={`M${x + 90} 198H${x + 260}V207H${x + 90}Z`} fill="#fffbe0" />
        </g>
      ))}
      {[
        [66, "#24315c"],
        [118, "#5b2a3c"],
        [470, "#1f5f57"],
        [716, "#24315c"],
        [846, "#5b2a3c"],
      ].map(([x, colour]) => (
        <Waiting key={x} x={x as number} colour={colour as string} />
      ))}
      <path d="M-80 372H1290V440H-80Z" fill="#8d8f98" />
      <path d="M-80 372H1290V384H-80Z" fill="#ffc52e" />
      {/* The board stands where nobody's head is in front of it. */}
      <path d="M1050 332V376M1138 332V376" stroke="#17203f" strokeWidth="7" />
      <rect
        x="1028"
        y="246"
        width="130"
        height="86"
        rx="6"
        fill="#ffc52e"
        stroke="#17203f"
        strokeWidth="5"
      />
      <text x="1093" y="283" textAnchor="middle" className="board-local">
        {MARATHI[asked]}
      </text>
      <text x="1093" y="322" textAnchor="middle" className="board-latin">
        {STATIONS[asked]}
      </text>
    </g>
  );
}

export function Scenery({ asked, still }: { asked: number; still: boolean }) {
  const root = useRef<SVGGElement>(null);
  // Starts at a platform. `way` is how far away it is.
  const train = useRef({ speed: 0, gone: 0, way: 0, hold: HOLD_SECONDS / 2 });
  const stop = useRef(asked);

  useEffect(() => {
    const now = train.current;
    if (stop.current !== asked && !still && Math.abs(now.way) > 1300) {
      now.way = BRAKE_WAY;
      now.speed = CRUISE;
      now.hold = HOLD_SECONDS;
    }
    stop.current = asked;

    const group = root.current;
    const stage = group?.closest<SVGElement>(".stage");
    if (!group || !stage) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = (name: string) =>
      group.querySelector<SVGElement>(`[data-layer=${name}]`)!;
    const layers = {
      far: layer("far"),
      near: layer("near"),
      posts: layer("posts"),
      platform: layer("platform"),
    };
    let before = performance.now();
    let lean = 0;
    let frame = requestAnimationFrame(function move(time) {
      // A hidden tab comes back without a jump.
      const seconds = Math.min(0.05, Math.max(0, (time - before) / 1000));
      before = time;
      const was = now.speed;
      if (now.way > 0) {
        // The same brake all the way, down to a slow last bit.
        now.speed = Math.max(
          14,
          Math.sqrt((2 * CRUISE * now.way) / BRAKE_SECONDS),
        );
        now.speed = Math.min(now.speed, CRUISE);
      } else if (now.hold > 0 && now.way > -1) {
        now.speed = 0;
        if (!still) now.hold -= seconds;
      } else {
        const target = still ? 0 : CRUISE;
        const step = (CRUISE / START_SECONDS) * seconds;
        now.speed += Math.max(-step, Math.min(step, target - now.speed));
      }
      let moved = now.speed * seconds;
      if (now.way > 0 && moved >= now.way) moved = now.way; // Halts exactly here.
      now.gone += moved;
      now.way -= moved;

      const put = (element: SVGElement, x: number) =>
        element.setAttribute("transform", `translate(${x.toFixed(1)})`);
      put(layers.far, -((now.gone * 0.04) % 1200));
      put(layers.near, -((now.gone * 0.13) % 1200));
      put(layers.posts, -(now.gone % 800));
      const there = Math.abs(now.way) < 1400;
      layers.platform.style.display = there ? "" : "none";
      if (there) put(layers.platform, now.way);

      const push = seconds ? (now.speed - was) / seconds / CRUISE : 0;
      lean += (Math.max(-0.4, Math.min(0.4, push)) - lean) * 0.06;
      stage.style.setProperty("--lean", lean.toFixed(3));
      stage.style.setProperty(
        "--platform",
        Math.max(0, 1 - Math.abs(now.way) / 1100).toFixed(2),
      );
      stage.style.setProperty("--ride", (now.speed / CRUISE).toFixed(2));
      frame = requestAnimationFrame(move);
    });
    return () => cancelAnimationFrame(frame);
  }, [asked, still]);

  return (
    <g ref={root}>
      <path d="M0 160H1200V440H0Z" fill="#212b58" />
      <circle cx="1080" cy="222" r="20" fill="#f6ecc9" />
      <circle cx="1072" cy="216" r="18" fill="#212b58" />
      <g data-layer="far">
        <City />
      </g>
      <g data-layer="near">
        <City near />
      </g>
      <g data-layer="posts">
        <path
          d="M0 214Q200 246 400 214T800 214T1200 214T1600 214T2000 214"
          stroke="#0e142b"
          strokeWidth="3"
          fill="none"
        />
        {[380, 1180, 1980].map((x) => (
          <g key={x}>
            <path d={`M${x} 160H${x + 12}V440H${x}Z`} fill="#0e142b" />
            <path d={`M${x - 26} 176H${x + 6}V184H${x - 26}Z`} fill="#fff3c4" />
          </g>
        ))}
        <path d="M0 418H2000V440H0Z" fill="#0e142b" />
      </g>
      <g data-layer="platform">
        <Platform asked={asked} />
      </g>
    </g>
  );
}
