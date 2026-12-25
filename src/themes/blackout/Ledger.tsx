"use client";

import { useEffect, useRef } from "react";
import type { LedgerEntry } from "@/hooks/useStorySession";

/**
 * The dead man's account book, where the detective's findings are written.
 * It only ever lists what has been found: no empty slots, no counts.
 */
export function Ledger({
  entries,
  fresh,
  onClose,
}: {
  entries: LedgerEntry[];
  fresh: LedgerEntry | null;
  onClose: () => void;
}) {
  const close = useRef<HTMLButtonElement>(null);
  const last = useRef<HTMLLIElement>(null);

  useEffect(() => {
    close.current?.focus();
    last.current?.scrollIntoView({ block: "nearest" });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="bk-ledger-wrap" onClick={onClose}>
      <aside
        className="bk-ledger"
        role="dialog"
        aria-modal="true"
        aria-label="The ledger"
        onClick={(event) => event.stopPropagation()}
      >
        <header>
          <p className="bk-ledger-head" lang="hi">
            बही
          </p>
          <p className="bk-ledger-sub">{fresh ? "Written into the ledger" : "What you have found"}</p>
        </header>
        <ol>
          {entries.map((entry) => {
            const isNew = entry === fresh;
            return (
              <li key={entry.clue.id} ref={isNew ? last : undefined} data-new={isNew}>
                <span className="bk-entry-time">{entry.time}</span>
                <p className="bk-entry-name">{entry.clue.name}</p>
                {entry.quote && (
                  <p className="bk-entry-quote" lang="hi">
                    {entry.quote.replace(/\[(LAUGH|CRY|SIGH|COUGH)\]\s*/g, "")}
                  </p>
                )}
                <p className="bk-entry-fact">{entry.clue.fact}</p>
              </li>
            );
          })}
        </ol>
        <button ref={close} type="button" className="bk-ledger-close" onClick={onClose}>
          <span lang="hi">बही बंद कीजिए</span>
          <span className="bk-en">Close the ledger</span>
        </button>
      </aside>
    </div>
  );
}
