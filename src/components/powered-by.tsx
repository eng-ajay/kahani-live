/** In the colours of sarvam.ai. Opens in a new tab, so nothing here is lost. */
export function PoweredBy({
  large = false,
  className = "",
}: {
  /** For the landing page: bigger, and it says how much of Sarvam is inside. */
  large?: boolean;
  className?: string;
}) {
  return (
    <a
      href="https://www.sarvam.ai"
      target="_blank"
      rel="noopener"
      className={`sarvam-badge inline-flex w-fit shrink-0 items-center gap-2 rounded-md leading-none whitespace-nowrap ${large ? "min-h-14 px-5 text-xl" : "min-h-11 px-4 text-lg"} ${className}`}
    >
      Powered by{" "}
      <strong
        translate="no"
        className={`font-bold ${large ? "text-2xl" : "text-xl"}`}
      >
        Sarvam&nbsp;AI
      </strong>
      {large && (
        <span className="ml-1 border-l border-current/30 py-1 pl-3 font-medium">
          all 11 products
        </span>
      )}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
