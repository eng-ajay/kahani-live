import { useEffect, useState } from "react";
import { Figure } from "@/components/figures";
import { Icon } from "@/components/icons";

/** The call with Savita. It has its own place, so it covers nobody. */
export function CallPanel({
  talking,
  onHangUp,
}: {
  talking: boolean;
  onHangUp: () => void;
}) {
  const [seconds, setSeconds] = useState(0);
  const [answered, setAnswered] = useState(false);
  if (talking && !answered) setAnswered(true);
  useEffect(() => {
    if (!answered) return;
    const timer = setInterval(() => setSeconds((before) => before + 1), 1000);
    return () => clearInterval(timer);
  }, [answered]);

  return (
    <section
      aria-label="Phone call"
      className="flex items-stretch overflow-hidden rounded-md border border-ink bg-savita text-white"
    >
      <svg
        viewBox="50 14 220 250"
        className="chatter w-28 shrink-0 self-end bg-[#dfe5f3] lg:w-40"
      >
        <Figure id="savita" speaking={talking} />
      </svg>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <p role="status" className="text-xl leading-tight font-semibold">
            On the phone with Savita
          </p>
          <p className="mt-1 flex items-center gap-2 text-white/85">
            Control room
            <span className="tabular-nums">
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-medium">
            {talking ? (
              <span aria-hidden className="call-waves">
                <i />
                <i />
                <i />
                <i />
              </span>
            ) : (
              <Icon name={answered ? "mic" : "phone"} />
            )}
            {!answered
              ? "Ringing…"
              : talking
                ? "Savita is talking"
                : "Your turn. Ask her for a hint"}
          </p>
          <button
            type="button"
            onClick={onHangUp}
            className="min-h-11 rounded-md bg-red px-5 text-lg font-semibold transition-colors hover:bg-red-deep"
          >
            Hang up
          </button>
        </div>
      </div>
    </section>
  );
}
