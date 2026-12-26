import { useEffect, useRef, useState } from "react";

const MAX_MS = 25_000; // Saaras takes at most 30 seconds.
const MIN_LEVEL = 0.02; // Quieter than this is silence.

type Session = {
  recorder: MediaRecorder;
  stream: MediaStream;
  context: AudioContext;
  timer: number;
  frame: number;
};

function close({ stream, context, timer, frame }: Session) {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  stream.getTracks().forEach((track) => track.stop());
  void context.close();
}

/** Records the mic. `onDone` gets null when nobody spoke. */
export function useRecorder(onDone: (audio: Blob | null) => void) {
  const [level, setLevel] = useState(0);
  const session = useRef<Session | null>(null);

  useEffect(
    () => () => {
      if (session.current) close(session.current);
      session.current = null;
    },
    [],
  );

  /** Throws when the browser or the player refuses the mic. */
  async function start() {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let loudest = 0;

    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = ({ data }) => chunks.push(data);
    recorder.onstop = () => {
      if (session.current !== current) return;
      close(current);
      session.current = null;
      setLevel(0);
      onDone(
        loudest < MIN_LEVEL
          ? null
          : new Blob(chunks, { type: recorder.mimeType }),
      );
    };

    const current: Session = {
      recorder,
      stream,
      context,
      timer: window.setTimeout(stop, MAX_MS),
      frame: 0,
    };
    const measure = () => {
      analyser.getFloatTimeDomainData(samples);
      const rms = Math.sqrt(
        samples.reduce((sum, value) => sum + value * value, 0) / samples.length,
      );
      loudest = Math.max(loudest, rms);
      setLevel(Math.min(1, rms * 6));
      current.frame = requestAnimationFrame(measure);
    };
    session.current = current;
    recorder.start();
    measure();
  }

  function stop() {
    if (session.current?.recorder.state === "recording")
      session.current.recorder.stop();
  }

  return { level, start, stop };
}
