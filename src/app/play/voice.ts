import type { Language } from "@/lib/sarvam";
import { voiceFor, type Line } from "@/lib/story";

export const VOICE_RATE = 24_000;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Bulbul lets an emotion colour everything after its tag. Closing it after the
 * first sentence keeps the rest of the line natural.
 */
function toScript({ text, emotion }: Line): string {
  if (emotion === "calm") return text;
  const [first] = text.match(/^.*?[.!?।…]+(?=\s|$)/) ?? [text];
  return `<${emotion}>${first}</${emotion}>${text.slice(first.length)}`;
}

async function request(line: Line, language: Language, signal: AbortSignal) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: toScript(line),
        speaker: voiceFor(line.character, language),
        language,
        format: "pcm",
      }),
      signal,
    });
    if (response.ok && response.body) return response.body;
    // Bulbul allows a few requests at once, so a busy moment passes quickly.
    if (response.status !== 429 || attempt === 5)
      throw new Error(`Voice failed: ${response.status}`);
    await pause(attempt * 400);
  }
}

/** One spoken line. It starts to load at once and can play while it loads. */
export class Voice {
  /** Resolves with false when there is nothing to play. */
  readonly ready: Promise<boolean>;
  private chunks: Float32Array<ArrayBuffer>[] = [];
  private ended = false;
  private onChange = () => {};

  /** Resolves when the whole line has loaded, or failed. */
  private loaded: Promise<void> = Promise.resolve();

  /**
   * Waits until the voice before it has loaded. Bulbul counts how many we ask
   * for at once, over all players.
   */
  constructor(
    line: Line,
    language: Language,
    signal: AbortSignal,
    before?: Voice,
  ) {
    this.ready = new Promise((resolve) => {
      this.loaded = (before?.loaded ?? Promise.resolve())
        .then(() => this.load(line, language, signal, () => resolve(true)))
        .catch(() => {})
        .finally(() => {
          this.ended = true;
          resolve(this.chunks.length > 0);
          this.onChange();
        });
    });
  }

  private async load(
    line: Line,
    language: Language,
    signal: AbortSignal,
    onFirst: () => void,
  ) {
    const reader = (await request(line, language, signal)).getReader();
    let rest = new Uint8Array(0);
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      // A chunk can end in the middle of a 2-byte sample.
      const bytes = new Uint8Array(rest.length + value.length);
      bytes.set(rest);
      bytes.set(value, rest.length);
      const even = bytes.length - (bytes.length % 2);
      rest = bytes.slice(even);
      if (even === 0) continue;
      const view = new DataView(bytes.buffer, 0, even);
      this.chunks.push(
        Float32Array.from(
          { length: even / 2 },
          (_, i) => view.getInt16(i * 2, true) / 32768,
        ),
      );
      onFirst();
      this.onChange();
    }
  }

  /** Resolves when the line ends or is cut off. */
  play(output: AudioNode, signal: AbortSignal): Promise<void> {
    const context = output.context as AudioContext;
    return new Promise((resolve) => {
      const volume = context.createGain();
      volume.connect(output);
      const sources = new Set<AudioBufferSourceNode>();
      let next = 0;
      let at = 0;
      const finish = () => {
        this.onChange = () => {};
        // A voice that stops at full volume makes a click, so it fades first.
        volume.gain.setTargetAtTime(0, context.currentTime, 0.008);
        for (const source of sources) {
          source.onended = null;
          source.stop(context.currentTime + 0.05);
        }
        sources.clear();
        signal.removeEventListener("abort", finish);
        resolve();
      };
      const schedule = () => {
        for (; next < this.chunks.length; next++) {
          const chunk = this.chunks[next];
          const buffer = context.createBuffer(1, chunk.length, VOICE_RATE);
          buffer.copyToChannel(chunk, 0);
          const source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(volume);
          at = Math.max(at, context.currentTime + 0.1);
          source.start(at);
          at += buffer.duration;
          sources.add(source);
          source.onended = () => {
            sources.delete(source);
            schedule();
          };
        }
        if (this.ended && sources.size === 0) finish();
      };
      if (signal.aborted) return resolve();
      signal.addEventListener("abort", finish);
      this.onChange = schedule;
      schedule();
    });
  }
}
