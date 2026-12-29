/**
 * This much quiet sends the clip. It can be short: a player who goes on before
 * the reply arrives cancels it, and both parts are sent together.
 */
const PAUSE_MS = 450;
const MAX_MS = 25_000; // Saaras takes at most 30 seconds.
const BEFORE_MS = 700; // Kept from before the first loud moment, so no word is cut.
const WAV_RATE = 16_000;

/** What the game plays reaches the mic up to this much later. */
const ECHO_DELAY_MS = 400;
/** This much is compared to tell an echo from the player. */
const ECHO_LOOK_MS = 650;
/** Quieter than this, the game cannot be heard in the mic. */
const SILENT = 0.002;

const loudness = (frame: Float32Array) =>
  Math.sqrt(
    frame.reduce((sum, value) => sum + value * value, 0) / frame.length,
  );

/**
 * A voice repeats itself 80 to 350 times a second. A fan, a rustle or a click
 * does not, however loud it is.
 */
function isVoice(samples: Float32Array, rate: number): boolean {
  const step = Math.max(1, Math.round(rate / 8000));
  const wave: number[] = [];
  for (let i = 0; i + step <= samples.length; i += step) {
    let sum = 0;
    for (let j = 0; j < step; j++) sum += samples[i + j];
    wave.push(sum / step);
  }
  const hz = rate / step;
  const last = Math.floor(hz / 80);
  const size = wave.length - last;
  for (let lag = Math.floor(hz / 350); lag <= last; lag++) {
    let match = 0;
    let a = 0;
    let b = 0;
    for (let i = 0; i < size; i++) {
      match += wave[i] * wave[i + lag];
      a += wave[i] ** 2;
      b += wave[i + lag] ** 2;
    }
    if (match > 0.6 * Math.sqrt(a * b)) return true;
  }
  return false;
}

/** How well b follows a, from -1 to 1. */
function likeness(a: number[], b: number[]): number {
  const mean = (list: number[]) =>
    list.reduce((sum, value) => sum + value, 0) / list.length;
  const [meanA, meanB] = [mean(a), mean(b)];
  let both = 0;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < a.length; i++) {
    const [da, db] = [a[i] - meanA, b[i] - meanB];
    both += da * db;
    sumA += da * da;
    sumB += db * db;
  }
  return sumA && sumB ? both / Math.sqrt(sumA * sumB) : 0;
}

/** Finds where the player starts and stops talking. Feed it every mic frame. */
export class SpeechDetector {
  /** Set while characters speak, so their echo does not count as the player. */
  strict = false;
  level = 0;

  private talking = false;
  private noise = 0.005;
  private loudMs = 0;
  private quietMs = 0;
  private before: Float32Array[] = [];
  private speech: Float32Array[] = [];
  private recent: number[] = [];
  /** The last moments of the mic, and of the game's own sound. */
  private heardLevels: number[] = [];
  private playedLevels: number[] = [];
  private previous: Float32Array = new Float32Array(0);

  constructor(private readonly rate: number) {}

  private ms = (frames: Float32Array[]) =>
    (frames.reduce((sum, frame) => sum + frame.length, 0) / this.rate) * 1000;

  /**
   * True when the mic hears the game and not the player: it gets loud and quiet
   * just as the game does, a little later, and it is not louder than the game.
   */
  private isEcho(played: number, ms: number): boolean {
    const look = Math.round(ECHO_LOOK_MS / ms);
    const delays = Math.round(ECHO_DELAY_MS / ms);
    this.heardLevels.push(this.level);
    this.playedLevels.push(played);
    if (this.heardLevels.length > look) this.heardLevels.shift();
    if (this.playedLevels.length > look + delays) this.playedLevels.shift();
    const loudest = Math.max(...this.playedLevels);
    if (loudest < SILENT || this.level > loudest) return false;
    const { length } = this.heardLevels;
    for (let delay = 0; this.playedLevels.length - delay >= length; delay++) {
      const end = this.playedLevels.length - delay;
      const part = this.playedLevels.slice(end - length, end);
      if (likeness(part, this.heardLevels) > 0.8) return true;
    }
    return false;
  }

  /** `played` is how loud the game itself is right now. */
  push(frame: Float32Array, played = 0): "start" | "stop" | null {
    const ms = this.ms([frame]);
    this.level = loudness(frame);
    const echo = this.isEcho(played, ms);

    // Speech has gaps and a fan has none, so the quietest recent moment is noise.
    this.recent.push(this.level);
    if (this.recent.length * ms > 1500) this.recent.shift();
    const quietest = Math.min(...this.recent);
    const settled = this.recent.length * ms > 1000;
    if (settled || quietest < this.noise) this.noise = quietest;

    const limit = this.strict
      ? Math.max(0.045, this.noise * 6)
      : Math.max(0.012, this.noise * 3);

    const both = new Float32Array(this.previous.length + frame.length);
    both.set(this.previous);
    both.set(frame, this.previous.length);
    this.previous = frame;
    const heard = (least: number) =>
      !echo && this.level > least && isVoice(both, this.rate);

    if (!this.talking) {
      this.before.push(frame);
      while (this.ms(this.before) > BEFORE_MS + this.loudMs)
        this.before.shift();
      this.loudMs = Math.max(0, this.loudMs + (heard(limit) ? ms : -ms / 2));
      if (this.loudMs < (this.strict ? 300 : 120)) return null;
      this.talking = true;
      this.quietMs = this.loudMs = 0;
      this.speech.push(...this.before);
      this.before = [];
      return "start";
    }

    this.speech.push(frame);
    this.quietMs = heard(limit * 0.6) ? 0 : this.quietMs + ms;
    if (this.quietMs < PAUSE_MS && this.ms(this.speech) < MAX_MS) return null;
    this.talking = false;
    return "stop";
  }

  /**
   * Everything said since the last `clear`. A player who pauses and goes on
   * before the reply gets both parts sent together.
   */
  clip(): Blob {
    while (this.ms(this.speech) > MAX_MS) this.speech.shift();
    return toWav(this.speech, this.rate);
  }

  clear() {
    this.talking = false;
    this.speech = [];
    this.before = [];
    this.loudMs = this.quietMs = 0;
  }
}

function toWav(frames: Float32Array[], rate: number): Blob {
  const samples = new Float32Array(frames.reduce((n, f) => n + f.length, 0));
  let offset = 0;
  for (const frame of frames) {
    samples.set(frame, offset);
    offset += frame.length;
  }

  const step = rate / WAV_RATE;
  const pcm = new Int16Array(Math.floor(samples.length / step));
  for (let i = 0; i < pcm.length; i++) {
    const part = samples.subarray(
      Math.floor(i * step),
      Math.max(Math.floor(i * step) + 1, Math.floor((i + 1) * step)),
    );
    const mean = part.reduce((sum, value) => sum + value, 0) / part.length;
    pcm[i] = Math.max(-1, Math.min(1, mean)) * 32767;
  }

  const header = new DataView(new ArrayBuffer(44));
  const word = (at: number, text: string) =>
    [...text].forEach((c, i) => header.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  header.setUint32(4, 36 + pcm.byteLength, true);
  word(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true); // PCM
  header.setUint16(22, 1, true); // mono
  header.setUint32(24, WAV_RATE, true);
  header.setUint32(28, WAV_RATE * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  word(36, "data");
  header.setUint32(40, pcm.byteLength, true);
  return new Blob([header, pcm], { type: "audio/wav" });
}
