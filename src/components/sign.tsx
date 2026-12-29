/** The signs inside the train: the scrolling LED line, and the lamps above the door. */
import { MAX_QUESTIONS, STATIONS } from "@/lib/story";

/** As the boards on the platforms say it, in Marathi. */
export const MARATHI = [
  "जोगेश्वरी",
  "राम मंदिर",
  "गोरेगाव",
  "मालाड",
  "कांदिवली",
  "बोरिवली",
  "दहिसर",
  "मीरा रोड",
  "भाईंदर",
  "नायगाव",
  "वसई रोड",
  "नालासोपारा",
  "विरार",
];

/** Decoration for the eye. The same facts are on the page as text. */
export function LedSign({ words }: { words: string[] }) {
  const line = words.map((word) => (
    <span key={word} lang={/[\u0900-\u097f]/.test(word) ? "mr" : "en"}>
      {word}
    </span>
  ));
  return (
    <div aria-hidden className="led">
      {/* A new message starts at its first word. */}
      <div key={words.join()} className="led-track">
        <p>{line}</p>
        <p>{line}</p>
      </div>
    </div>
  );
}

/** One lamp for each stop. The train moves one stop with every question. */
export function RouteMap({ asked }: { asked: number }) {
  return (
    <div
      className="route"
      style={
        { "--stops": STATIONS.length, "--at": asked } as React.CSSProperties
      }
    >
      <p className="sr-only">
        {asked === MAX_QUESTIONS
          ? "The train is at Virar, the last stop."
          : `The train is at ${STATIONS[asked]}. Next stop: ${STATIONS[asked + 1]}.`}
      </p>
      <div aria-hidden className="route-line">
        <span className="route-done" />
        <svg viewBox="0 0 44 22" className="route-train">
          <path
            d="M3 3H33C39 3 42 9 42 15V18H3Z"
            fill="#f5f2e6"
            stroke="#17203f"
            strokeWidth="2"
          />
          <path d="M3 12.5H41.5V18H3Z" fill="#c8321a" />
          <path
            d="M7 6.5H13V10.5H7ZM16 6.5H22V10.5H16ZM25 6.5H31V10.5H25Z"
            fill="#17203f"
          />
        </svg>
      </div>
      <ol aria-hidden className="route-stops">
        {STATIONS.map((station, index) => (
          <li
            key={station}
            data-is={
              index === asked ? "here" : index < asked ? "passed" : undefined
            }
          >
            <span className="route-lamp" />
            <span lang="mr" className="route-local">
              {MARATHI[index]}
            </span>
            <span className="route-latin">{station}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
