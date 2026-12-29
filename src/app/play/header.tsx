import Link from "next/link";
import { LedSign, MARATHI, RouteMap } from "@/components/sign";
import { MAX_QUESTIONS, STATIONS } from "@/lib/story";

/** The route is the timer: every question moves the train one stop. */
export function Header({
  asked,
  standing,
  found,
}: {
  asked: number;
  standing: boolean;
  /** The title of a clue that was found just now. */
  found?: string;
}) {
  const next = asked + 1;
  const words = found
    ? ["पुरावा सापडला", `Clue found: ${found}`]
    : standing
      ? ["शेवटची लोकल: विरार", "Last local: Virar", "The red bag is missing"]
      : asked === MAX_QUESTIONS
        ? ["शेवटचे स्टेशन: विरार", "Last stop: Virar"]
        : [
            `पुढील स्टेशन: ${MARATHI[next]}`,
            `Next station: ${STATIONS[next]}`,
            ...(next === MAX_QUESTIONS ? ["Last question"] : []),
          ];
  return (
    <header className="px-4 pt-3 pb-3 lg:px-8 lg:pt-4 lg:pb-4">
      <div className="flex items-center gap-4 lg:gap-8">
        <Link
          href="/"
          className="shrink-0 font-display text-2xl leading-none whitespace-nowrap lg:text-3xl"
        >
          <span lang="hi">कहानी</span>{" "}
          <span className="font-press text-xl text-red italic lg:text-2xl">
            Live
          </span>
        </Link>
        <LedSign words={words} />
      </div>
      <RouteMap asked={asked} />
    </header>
  );
}
