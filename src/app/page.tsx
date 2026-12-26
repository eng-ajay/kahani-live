"use client";

import Link from "next/link";
import { useRef, useState } from "react";

type Line = {
  character: string;
  speaker: string;
  emotion?: string;
  text: string;
};

// Checkpoint 2 demo scene. Voice ids: replace with ones from the Bulbul v4 Pro guide.
const SCENE: Line[] = [
  {
    character: "Narrator",
    speaker: "mukul_hi_suspense",
    text: "रात के बारह बजे, मुंबई लोकल का आख़िरी डिब्बा। सब सो रहे थे... सिवाय एक के।",
  },
  {
    character: "Inspector Rao",
    speaker: "mukul_hi_suspense",
    emotion: "angry",
    text: "रुको! तुम कल रात कहाँ थे? सच बताओ!",
  },
  {
    character: "Meera",
    speaker: "mukul_hi_suspense",
    emotion: "fear",
    text: "[SIGH] मैं... मैं तो घर पे थी, इंस्पेक्टर साहब।",
  },
  {
    character: "Inspector Rao",
    speaker: "mukul_hi_suspense",
    emotion: "whisper",
    text: "तो फिर ये फटा हुआ टिकट तुम्हारी जेब में कैसे आया?",
  },
];

export default function Home() {
  const [lines, setLines] = useState(SCENE);
  const [playing, setPlaying] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ms, setMs] = useState<Record<number, number>>({});
  const stop = useRef(false);

  async function speak(i: number) {
    const line = lines[i];
    const t0 = performance.now();
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text: line.text,
        speaker: line.speaker,
        language: "hi-IN",
        emotion: line.emotion,
      }),
    });
    if (!res.ok) throw new Error((await res.json()).error ?? res.statusText);
    const blob = await res.blob();
    setMs((m) => ({ ...m, [i]: Math.round(performance.now() - t0) }));
    const audio = new Audio(URL.createObjectURL(blob));
    await new Promise<void>((resolve, reject) => {
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error("Audio playback failed"));
      audio.play().catch(reject);
    });
  }

  async function playAll(from = 0, only = false) {
    setError(null);
    stop.current = false;
    try {
      for (let i = from; i < lines.length; i++) {
        if (stop.current) break;
        setPlaying(i);
        await speak(i);
        if (only) break;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setPlaying(null);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm uppercase tracking-widest text-amber-400">
          Kahani Live · Episode 1
        </p>
        <h1 className="mt-2 text-4xl font-bold">Mumbai Local Mystery</h1>
        <p className="mt-2 text-zinc-400">
          A live audio drama in Indian languages. Voices by Sarvam Bulbul v4 Pro.
        </p>

        <div className="mt-8 flex gap-3">
          <button
            onClick={() => playAll()}
            disabled={playing !== null}
            className="rounded-full bg-amber-400 px-6 py-3 font-semibold text-black disabled:opacity-50"
          >
            {playing !== null ? "Playing…" : "▶ Play scene"}
          </button>
          {playing !== null && (
            <button
              onClick={() => (stop.current = true)}
              className="rounded-full border border-zinc-700 px-6 py-3"
            >
              Stop
            </button>
          )}
          {playing === null && (
            <Link
              href="/play"
              className="rounded-full border border-zinc-700 px-6 py-3"
            >
              Play live game
            </Link>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded bg-red-950 p-3 text-red-300">{error}</p>
        )}

        <ol className="mt-8 space-y-4">
          {lines.map((line, i) => (
            <li
              key={i}
              className={`rounded-xl border p-4 transition ${
                playing === i
                  ? "border-amber-400 bg-zinc-900"
                  : "border-zinc-800"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-amber-300">
                  {line.character}
                  {line.emotion && (
                    <span className="ml-2 rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
                      {line.emotion}
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-2 text-zinc-500">
                  {ms[i] !== undefined && <span>{ms[i]} ms</span>}
                  <input
                    value={line.speaker}
                    onChange={(e) =>
                      setLines((ls) =>
                        ls.map((l, j) =>
                          j === i ? { ...l, speaker: e.target.value } : l,
                        ),
                      )
                    }
                    className="w-40 rounded bg-zinc-900 px-2 py-1 text-xs text-zinc-300"
                    aria-label="Voice id"
                  />
                  <button
                    onClick={() => playAll(i, true)}
                    disabled={playing !== null}
                    className="text-amber-400 disabled:opacity-40"
                    aria-label="Play line"
                  >
                    ▶
                  </button>
                </span>
              </div>
              <p className="mt-2 text-lg">{line.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
