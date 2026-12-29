/** Opens in a new tab, because leaving the game ends the story. */
export function PoweredBy({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://www.sarvam.ai"
      target="_blank"
      rel="noopener"
      className={`inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-md border border-white/15 bg-white/5 px-4 text-lg leading-none whitespace-nowrap text-ink transition-colors hover:bg-white/12 ${className}`}
    >
      Powered by{" "}
      <strong translate="no" className="text-xl font-bold">
        Sarvam&nbsp;AI
      </strong>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
