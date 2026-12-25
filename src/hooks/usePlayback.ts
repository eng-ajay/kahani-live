"use client";

import { useEffect, useMemo, useRef } from "react";
import { TTS_ENDPOINT } from "@/lib/config";
import { audioContext, playCue } from "@/lib/sound";
import type { Line, Voice } from "@/lib/types";

/**
 * Speaks a list of lines in order.
 *
 * AJAY: this is the simple version of the audio queue. Replace the inside of
 * this hook with the final one; keep the returned shape.
 *
 * - `play(lines, options)` resolves when the last line has finished.
 *   `onLine` fires as each line starts, with `voiced` false when its audio
 *   could not be fetched (the line is then shown for a reading pause).
 * - `skip()` cuts the current line short. `stop()` ends the whole run.
 * - `level()` is the loudness of the voice right now, 0 to 1. The scene
 *   lighting follows it.
 */
export type PlayOptions = {
  voiceOf: (character: string) => Voice | undefined;
  onLine: (line: Line, voiced: boolean) => void;
  /** Skip speech entirely and show each line briefly. For tests. */
  silent?: boolean;
};

export type Playback = {
  play: (lines: Line[], options: PlayOptions) => Promise<void>;
  skip: () => void;
  stop: () => void;
  level: () => number;
};

async function fetchSpeech(line: Line, voice: Voice | undefined, signal: AbortSignal) {
  if (!voice) return null;
  try {
    const res = await fetch(TTS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: line.text,
        speaker: voice.speaker,
        language: voice.language,
        ...(line.emotion ? { emotion: line.emotion } : {}),
      }),
      signal,
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    return blob.size > 0 ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}

class Player implements Playback {
  private run = 0;
  private abort: AbortController | null = null;
  private audio: HTMLAudioElement | null = null;
  private analyser: AnalyserNode | null = null;
  private samples: Uint8Array<ArrayBuffer> | null = null;
  private speaking: "voice" | "text" | null = null;
  private cut: (() => void) | null = null;

  /** One audio element, routed through an analyser so the scene can follow the voice. */
  private element(): HTMLAudioElement {
    if (this.audio) return this.audio;
    const audio = new Audio();
    this.audio = audio;
    const ctx = audioContext();
    if (ctx) {
      try {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        ctx.createMediaElementSource(audio).connect(analyser).connect(ctx.destination);
        this.analyser = analyser;
        this.samples = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      } catch {
        // The element still plays on its own.
      }
    }
    return audio;
  }

  level = (): number => {
    if (this.speaking === "text")
      return 0.32 + 0.2 * Math.sin(performance.now() / 170) * Math.sin(performance.now() / 610);
    if (this.speaking !== "voice" || !this.analyser || !this.samples) return 0;
    this.analyser.getByteTimeDomainData(this.samples);
    let sum = 0;
    for (const sample of this.samples) sum += (sample - 128) ** 2;
    return Math.min(1, (Math.sqrt(sum / this.samples.length) / 128) * 4.5);
  };

  skip = () => this.cut?.();

  stop = () => {
    this.run++;
    this.abort?.abort();
    this.abort = null;
    this.audio?.pause();
    this.speaking = null;
    this.cut?.();
  };

  /** Resolves when the wait is over or the line is skipped. */
  private hold(start: (done: () => void) => void): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        this.cut = null;
        resolve();
      };
      this.cut = done;
      start(done);
    });
  }

  play = async (lines: Line[], { voiceOf, onLine, silent }: PlayOptions) => {
    this.stop();
    const run = this.run;
    const abort = new AbortController();
    this.abort = abort;

    const clips: (Promise<string | null> | undefined)[] = [];
    const fetchClip = (i: number) => {
      if (i < lines.length && !silent)
        clips[i] ??= fetchSpeech(lines[i], voiceOf(lines[i].character), abort.signal);
    };

    fetchClip(0);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!silent) await playCue(line.sfxBefore);
      const url = (await clips[i]) ?? null;
      if (run !== this.run) {
        if (url) URL.revokeObjectURL(url);
        break;
      }
      fetchClip(i + 1); // Fetch the next line while this one plays.

      let voiced = false;
      if (url) {
        const audio = this.element();
        audio.src = url;
        voiced = await audio.play().then(
          () => true,
          () => false,
        );
        onLine(line, voiced);
        if (voiced) {
          this.speaking = "voice";
          await this.hold((done) => {
            audio.onended = done;
            audio.onerror = done;
          });
          audio.onended = audio.onerror = null;
          audio.pause();
        }
        URL.revokeObjectURL(url);
      } else {
        onLine(line, false);
      }
      if (!voiced) {
        // No audio: leave the line up long enough to read.
        this.speaking = "text";
        const pause = silent ? 500 : Math.max(2200, line.text.length * 70);
        await this.hold((done) => setTimeout(done, pause));
      }
      this.speaking = null;
      if (run !== this.run) break;
      if (!silent) await playCue(line.sfxAfter);
      if (run !== this.run) break;
    }
  };
}

export function usePlayback(): Playback {
  const ref = useRef<Player | null>(null);
  // Stop talking when the page is left or hidden.
  useEffect(() => () => ref.current?.stop(), []);
  return useMemo(() => {
    const player = () => (ref.current ??= new Player());
    return {
      play: (lines, options) => player().play(lines, options),
      skip: () => player().skip(),
      stop: () => player().stop(),
      level: () => player().level(),
    };
  }, []);
}
