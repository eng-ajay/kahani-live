import { useCallback, useEffect, useRef, useState } from "react";
import { addWorklet } from "./speaker";
import { SpeechDetector } from "./speech-detector";

const WORKLET = `registerProcessor("tap", class extends AudioWorkletProcessor {
  frame = new Float32Array(1024);
  filled = 0;
  played = 0;
  constructor() {
    super();
    this.port.onmessage = ({ data: game }) =>
      game.onmessage = ({ data }) => this.played = data;
  }
  process([[channel]]) {
    if (!channel) return true;
    this.frame.set(channel, this.filled);
    this.filled += channel.length;
    if (this.filled === this.frame.length) {
      this.port.postMessage({ frame: this.frame.slice(), played: this.played });
      this.filled = 0;
    }
    return true;
  }
});`;

/** off: ignore the mic. strict: characters are speaking. */
export type MicMode = "off" | "strict" | "open";

/** A piece of the mic, and how loud the game was at that same moment. */
type Heard = { frame: Float32Array; played: number };

type Session = {
  stream: MediaStream;
  context: AudioContext;
  tap: AudioWorkletNode;
  detector: SpeechDetector;
};

/** Listens all the time. Calls back when the player starts and stops talking. */
export function useMic(
  mode: MicMode,
  handlers: {
    onStart: () => void;
    onStop: (clip: Blob) => void;
    /** Tells how loud the game itself is. */
    game: () => Promise<MessagePort> | undefined;
  },
) {
  const [level, setLevel] = useState(0);
  const [on, setOn] = useState(false);
  const session = useRef<Session | null>(null);
  // Opening takes a while. Closing, or opening again, makes the older one stale.
  const opening = useRef(0);
  const latest = useRef({ mode, ...handlers });

  useEffect(() => {
    latest.current = { mode, ...handlers };
    const detector = session.current?.detector;
    if (!detector) return;
    detector.strict = mode === "strict";
    if (mode === "off") detector.clear();
  });

  const close = useCallback(() => {
    opening.current++;
    const current = session.current;
    if (!current) return;
    session.current = null;
    current.tap.port.onmessage = null;
    void current.context.close();
    current.stream.getTracks().forEach((track) => track.stop());
    setLevel(0);
    setOn(false);
  }, []);

  useEffect(() => close, [close]);

  /** Throws when the browser or the player refuses the mic. */
  async function open() {
    if (session.current) return;
    const mine = ++opening.current;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        // All that this computer plays, where the browser can. An older browser
        // reads the word as a plain yes.
        echoCancellation: { ideal: "all" as unknown as boolean },
        noiseSuppression: true,
        autoGainControl: false, // It would turn a fan up to the level of a voice.
      },
    });
    const context = new AudioContext();
    await addWorklet(context, WORKLET);
    if (mine !== opening.current) {
      void context.close();
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const source = context.createMediaStreamSource(stream);
    const tap = new AudioWorkletNode(context, "tap", { numberOfOutputs: 0 });
    const detector = new SpeechDetector(context.sampleRate);
    detector.strict = latest.current.mode === "strict";
    let frames = 0;
    tap.port.onmessage = ({ data }: MessageEvent<Heard>) => {
      if (latest.current.mode === "off") return;
      const change = detector.push(data.frame, data.played);
      if (++frames % 3 === 0) setLevel(Math.min(1, detector.level * 6));
      if (change === "start") latest.current.onStart();
      if (change === "stop") latest.current.onStop(detector.clip());
    };
    source.connect(tap);
    // Without it the detector still works, as it did before.
    latest.current
      .game()
      ?.then((port) => tap.port.postMessage(port, [port]))
      .catch(() => {});
    session.current = { stream, context, tap, detector };
    setOn(true);
  }

  /** The reply is here, so the next words start a new question. */
  function clear() {
    session.current?.detector.clear();
  }

  return { level, on, open, close, clear };
}
