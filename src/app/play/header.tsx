import { Logo } from "@/components/logo";
import { LedSign, MARATHI, RouteMap } from "@/components/sign";
import { MAX_QUESTIONS, STATIONS } from "@/lib/story";

/** The route is the timer: every question moves the train one stop. */
export function Header({
  asked,
  standing,
  found,
  onLeave,
  children,
}: {
  asked: number;
  standing: boolean;
  /** The title of a clue that was found just now. */
  found?: string;
  /** Set while a story is on. Asks before the player leaves it. */
  onLeave?: () => void;
  /** Sound, languages and the script. */
  children?: React.ReactNode;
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
    <header className="hud-top shrink-0 px-4 pt-3 pb-2 lg:px-8 lg:pt-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:flex-nowrap lg:gap-x-8">
        <Logo onLeave={onLeave} />
        <LedSign words={words} />
        {children && <div className="w-full lg:w-auto">{children}</div>}
      </div>
      {!standing && <RouteMap asked={asked} />}
    </header>
  );
}
