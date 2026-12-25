"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
} from "react";
import type { ThemeProps } from "../types";
import "./blackout.css";
import { displayFace, handFace, labelFace, textFace } from "./fonts";
import { isFigureId, type FigureId } from "./figures";
import { Ledger } from "./Ledger";
import { COMPACT, Scene, WIDE } from "./Scene";

const SCENE_HINDI: Record<string, string> = {
  study: "दफ़्तर",
  drawing_room: "बैठक",
  kitchen_yard: "हरिपद की कोठरी",
  veranda: "बरामदा",
};

const RICE_CUE = "rice_grains_falling";
const COMPACT_QUERY = "(max-width: 820px), (max-aspect-ratio: 1/1)";
const STILL_QUERY = "(prefers-reduced-motion: reduce)";

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Bulbul reads [SIGH] and friends as sounds. They are not for the eye. */
function forReading(text: string): string {
  return text.replace(/\[(LAUGH|CRY|SIGH|COUGH)\]\s*/g, "");
}

export default function BlackoutTheme({ story, session, voiceLabel }: ThemeProps) {
  const { phase, state, line, ending } = session;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const compact = useMedia(COMPACT_QUERY);
  const still = useMedia(STILL_QUERY);
  const [draft, setDraft] = useState("");
  const [ledgerOpen, setLedgerOpen] = useState(false);

  // The rice is shown from the line that pours it, until the game restarts.
  const [rice, setRice] = useState(false);
  const [lastLine, setLastLine] = useState(line);
  if (line !== lastLine) {
    setLastLine(line);
    if (line?.sfxAfter === RICE_CUE) setRice(true);
    else if (state.turn === 0) setRice(false);
  }

  const speaking = phase === "speaking" && line ? line : null;
  const speaker = speaking ? speaking.character : null;
  const character = (id: string) => story.characters.find((c) => c.id === id);
  const finished = ending !== null && phase !== "speaking";
  const playerTurn = (phase === "awaiting" || phase === "listening") && !finished;

  const present = (
    state.scene === "kitchen_yard" ? ["nirmal", "haripada"] : story.characters.map((c) => c.id)
  )
    .concat(speaker ?? [])
    .filter(isFigureId) as FigureId[];

  // Light follows the voice. Written straight to CSS variables, outside React.
  const level = session.level;
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let frame = 0;
    let voice = 0;
    const tick = (now: number) => {
      const target = level();
      if (still) {
        el.style.setProperty("--v", target > 0 ? "0.5" : "0");
        el.style.setProperty("--f", "0.5");
      } else {
        voice += (target - voice) * (target > voice ? 0.5 : 0.14);
        const flicker =
          0.5 + 0.22 * Math.sin(now / 173) + 0.16 * Math.sin(now / 61 + 1.3) + 0.12 * Math.sin(now / 419);
        el.style.setProperty("--v", voice.toFixed(3));
        el.style.setProperty("--f", flicker.toFixed(3));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [level, still]);

  const showLedger = ledgerOpen || session.freshClue !== null;
  const closeLedger = () => {
    setLedgerOpen(false);
    session.dismissClue();
    input.current?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || !playerTurn) return;
    session.say(draft);
    setDraft("");
  };

  const releaseMic = () => {
    if (phase !== "listening") return;
    session.releaseMic();
    if (!session.micAvailable) input.current?.focus();
  };

  const suspects = story.characters.filter((c) => c.suspect);
  const dawn = state.scene === "veranda" ? 1 : session.progress;

  return (
    <div
      ref={root}
      className={`bk ${textFace.variable} ${displayFace.variable} ${handFace.variable} ${labelFace.variable}`}
      data-phase={phase}
      data-scene={state.scene}
      data-lit={phase !== "intro"}
      data-emotion={speaking?.emotion ?? "none"}
      data-finished={finished}
      style={{ "--dawn": dawn.toFixed(3) } as CSSProperties}
    >
      <div className="bk-stage">
        <Scene
          layout={compact ? COMPACT : WIDE}
          scene={state.scene}
          present={present}
          speaker={speaker}
          rice={rice}
        />
        <div className="bk-scrim" />
      </div>

      <header className="bk-top">
        <Link href="/" className="bk-home">
          <span aria-hidden="true">←</span> कहानी Live
        </Link>
        {phase !== "intro" && (
          <>
            <p className="bk-place">
              <span lang="hi">{SCENE_HINDI[state.scene] ?? ""}</span>
              <span className="bk-place-en">
                {story.scenes.find((s) => s.id === state.scene)?.name}
              </span>
            </p>
            <p className="bk-clock" aria-label={`Story time ${session.clock}`}>
              {session.clock}
            </p>
            {session.ledger.length > 0 && (
              <button type="button" className="bk-ledger-tab" onClick={() => setLedgerOpen(true)}>
                <span lang="hi">बही</span> <span className="bk-en">Ledger</span>
              </button>
            )}
          </>
        )}
      </header>

      {phase === "intro" ? (
        <main className="bk-intro">
          <p className="bk-kicker">कलकत्ता · अगस्त 1943</p>
          <h1 lang="hi">{story.titleHindi}</h1>
          <p className="bk-intro-title">{story.title}</p>
          <p className="bk-tagline">{story.tagline}</p>
          <p className="bk-synopsis">{story.synopsis}</p>
          <p className="bk-role">
            You are the {story.player.role.toLowerCase()}. {story.player.goal}
          </p>
          <button type="button" className="bk-begin" onClick={session.begin}>
            <span lang="hi">लालटेन जलाइए</span>
            <span className="bk-en">Light the lantern</span>
          </button>
          <p className="bk-note">
            {story.contentNote} Spoken in Hindi with English subtitles. Turn your sound on.
          </p>
        </main>
      ) : (
        <main className="bk-play">
          <section className="bk-words" aria-live="polite">
            {phase === "thinking" && (
              <>
                <p className="bk-label">आपने पूछा · You asked</p>
                <p className="bk-asked" lang="hi">
                  {session.asked}
                </p>
                <p className="bk-waiting">
                  <span aria-hidden="true" className="bk-dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="bk-sr">Waiting for an answer</span>
                </p>
              </>
            )}

            {phase === "error" && (
              <div role="alert">
                <p className="bk-line" lang="hi">
                  जवाब नहीं आया। बारिश में तार टूट गया लगता है।
                </p>
                <p className="bk-sub">No answer came back. Nothing is lost; try that again.</p>
                <button type="button" className="bk-choice" onClick={session.retry}>
                  <span lang="hi">फिर पूछिए</span>
                  <span className="bk-en">Ask again</span>
                </button>
              </div>
            )}

            {phase === "listening" && (
              <p className="bk-hearing">
                <span className="bk-bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span lang="hi">बोलिए, सुन रहे हैं…</span>
              </p>
            )}

            {phase !== "thinking" && phase !== "error" && !finished && line && (
              <div className="bk-speech" data-past={!speaking} key={line.text}>
                <p className="bk-slate">
                  {speaking && (
                    <span className="bk-bars" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                  <b lang="hi">{character(line.character)?.nameHindi ?? line.character}</b>
                  {speaking && (
                    <span className="bk-tag">
                      {session.voiced
                        ? [line.emotion, voiceLabel].filter(Boolean).join(" · ")
                        : "text only"}
                    </span>
                  )}
                </p>
                <p className="bk-line" lang="hi">
                  {forReading(line.text)}
                </p>
                <p className="bk-sub">{line.subtitle}</p>
              </div>
            )}

            {finished && ending && (
              <div className="bk-ending">
                <p className="bk-label">अंत · An ending</p>
                <h2 lang="hi">{ending.titleHindi}</h2>
                <p className="bk-ending-en">{ending.title}</p>
                <div className="bk-row">
                  <button type="button" className="bk-choice" onClick={session.restart}>
                    <span lang="hi">फिर से खेलिए</span>
                    <span className="bk-en">Play again</span>
                  </button>
                  <Link href="/" className="bk-choice bk-quiet">
                    <span lang="hi">सभी कहानियाँ</span>
                    <span className="bk-en">All stories</span>
                  </Link>
                </div>
              </div>
            )}
          </section>

          {!finished && (
            <section className="bk-dock" aria-label="Your turn">
              {phase === "speaking" && (
                <button type="button" className="bk-skip" onClick={session.skip}>
                  <span lang="hi">आगे</span> <span className="bk-en">Skip line</span>
                </button>
              )}

              {playerTurn && state.beat === "accusation" && (
                <div className="bk-options">
                  <p className="bk-label">किसका नाम लेंगे? · Name one</p>
                  <div className="bk-row">
                    {suspects.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="bk-choice"
                        onClick={() => session.say(`क़ातिल ${c.nameHindi} है।`)}
                      >
                        <span lang="hi">{c.nameHindi}</span>
                        <span className="bk-en">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {playerTurn && state.beat === "choice" && (
                <div className="bk-options">
                  <p className="bk-label">फ़ैसला आपका है · It is your decision</p>
                  <div className="bk-row">
                    <button type="button" className="bk-choice" onClick={() => session.say("सच बता दीजिए।")}>
                      <span lang="hi">सच बता दीजिए</span>
                      <span className="bk-en">Tell the police</span>
                    </button>
                    <button type="button" className="bk-choice" onClick={() => session.say("चुप रहते हैं।")}>
                      <span lang="hi">चुप रहते हैं</span>
                      <span className="bk-en">Stay silent</span>
                    </button>
                  </div>
                </div>
              )}

              {playerTurn && (
                <>
                  <div className="bk-ask">
                    <button
                      type="button"
                      className="bk-mic"
                      data-on={phase === "listening"}
                      aria-pressed={phase === "listening"}
                      aria-label="Hold to talk"
                      onPointerDown={session.holdMic}
                      onPointerUp={releaseMic}
                      onPointerLeave={releaseMic}
                      onKeyDown={(e) => {
                        if ((e.key === " " || e.key === "Enter") && !e.repeat) session.holdMic();
                      }}
                      onKeyUp={(e) => {
                        if (e.key === " " || e.key === "Enter") releaseMic();
                      }}
                    >
                      <MicIcon />
                      <span lang="hi">{phase === "listening" ? "सुन रहे हैं" : "दबाकर बोलिए"}</span>
                    </button>
                    <form className="bk-form" onSubmit={submit}>
                      <input
                        ref={input}
                        lang="hi"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="या यहाँ लिखकर पूछिए…"
                        aria-label="Type what you want to say"
                        autoComplete="off"
                        enterKeyHint="send"
                        maxLength={300}
                      />
                      <button type="submit" disabled={!draft.trim()}>
                        <span lang="hi">पूछिए</span>
                      </button>
                    </form>
                  </div>
                  {session.micMissed && !session.micAvailable && (
                    <p className="bk-mic-note" role="status">
                      Voice input is not connected yet. Type your question for now.
                    </p>
                  )}
                </>
              )}
            </section>
          )}
        </main>
      )}

      {showLedger && (
        <Ledger entries={session.ledger} fresh={session.freshClue} onClose={closeLedger} />
      )}
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <path
        d="M12 3.2a3 3 0 0 0-3 3v5.3a3 3 0 0 0 6 0V6.2a3 3 0 0 0-3-3Zm-6 8.3a6 6 0 0 0 12 0M12 17.5v3.3m-3.4 0h6.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
