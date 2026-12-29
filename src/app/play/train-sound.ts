/** The soft sound of the train, made here so that there is no file to load. */

const LOUD = 0.05;
/** Low enough that the mic and Saaras do not notice it. */
const QUIET = 0.012;
const SECONDS = 6;

/** Rail noise with the "dhak-dhak, dhak-dhak" of the joints, as one loop. */
function makeLoop(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate;
  const length = rate * SECONDS;
  const buffer = context.createBuffer(1, length, rate);
  const out = buffer.getChannelData(0);

  const extra = rate / 2;
  const noise = new Float32Array(length + extra);
  let slow = 0;
  for (let i = 0; i < noise.length; i++) {
    slow += (Math.random() * 2 - 1 - slow) * 0.03;
    noise[i] = slow * 3;
  }
  for (let i = 0; i < length; i++) out[i] = noise[i];
  // The end fades into the start, so the loop has no click.
  for (let i = 0; i < extra; i++) {
    const mix = i / extra;
    out[i] = noise[i] * mix + noise[length + i] * (1 - mix);
  }

  for (let beat = 0.4; beat < SECONDS - 0.5; beat += 1.5)
    for (const [delay, level] of [
      [0, 0.9],
      [0.16, 0.65],
    ]) {
      const from = Math.round((beat + delay) * rate);
      for (let i = 0; i < rate * 0.14; i++) {
        const time = i / rate;
        const shape = Math.min(1, time / 0.004) * Math.exp(-time * 34);
        out[from + i] += Math.sin(2 * Math.PI * 92 * time) * shape * level;
      }
    }
  return buffer;
}

export class TrainSound {
  private readonly gain: GainNode;

  constructor(
    private readonly context: AudioContext,
    private readonly out: AudioNode,
  ) {
    this.gain = context.createGain();
    this.gain.gain.value = 0;
    const source = context.createBufferSource();
    source.buffer = makeLoop(context);
    source.loop = true;
    source.connect(this.gain).connect(out);
    source.start();
  }

  set(level: "loud" | "quiet" | "off") {
    const value = level === "loud" ? LOUD : level === "quiet" ? QUIET : 0;
    this.gain.gain.setTargetAtTime(value, this.context.currentTime, 0.4);
  }

  /** The "ding-dong" before a station. */
  chime() {
    this.ring([
      [0, 784],
      [0.42, 622],
    ]);
  }

  /** Three rising notes for a new clue. */
  found() {
    this.ring([
      [0, 523],
      [0.13, 659],
      [0.26, 784],
    ]);
  }

  private ring(notes: [delay: number, pitch: number][]) {
    const { currentTime: now } = this.context;
    for (const [delay, pitch] of notes) {
      const tone = this.context.createOscillator();
      tone.frequency.value = pitch;
      const volume = this.context.createGain();
      volume.gain.setValueAtTime(0, now + delay);
      volume.gain.linearRampToValueAtTime(0.035, now + delay + 0.01);
      volume.gain.setTargetAtTime(0, now + delay + 0.05, 0.22);
      tone.connect(volume).connect(this.out);
      tone.start(now + delay);
      tone.stop(now + delay + 1.6);
    }
  }
}
