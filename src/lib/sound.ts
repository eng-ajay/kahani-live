import { SFX_BASE } from "./config";

/**
 * Sound cues and ambience, by name.
 *
 * A cue is looked up as a file first: public/sfx/<name>.mp3. No such files
 * exist yet, so most cues fall back to a small synthesised version below, and
 * a cue with neither a file nor a synth is silently skipped.
 */

let context: AudioContext | null = null;

/** The one AudioContext the app shares. Null on the server or without Web Audio. */
export function audioContext(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  return context;
}

/** Browsers only allow sound after a click. Call this from that click. */
export async function unlockAudio(): Promise<void> {
  const ctx = audioContext();
  if (ctx?.state === "suspended") await ctx.resume().catch(() => {});
}

const files = new Map<string, Promise<AudioBuffer | null>>();
let onDisk: Set<string> | null = null;

/**
 * Tells the sound engine which cue files exist in public/sfx, so it does not
 * ask the server for the ones that do not. The story page passes this in.
 */
export function setSoundFiles(names: string[]): void {
  onDisk = new Set(names);
}

function loadFile(name: string): Promise<AudioBuffer | null> {
  const ctx = audioContext();
  if (!ctx || !/^[a-z0-9_]+$/.test(name) || (onDisk && !onDisk.has(name)))
    return Promise.resolve(null);
  let file = files.get(name);
  if (!file) {
    file = fetch(`${SFX_BASE}/${name}.mp3`)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((data) => (data ? ctx.decodeAudioData(data) : null))
      .catch(() => null);
    files.set(name, file);
  }
  return file;
}

// ---------- synthesised stand-ins ----------

let noiseBuffer: AudioBuffer | null = null;
function noise(ctx: AudioContext): AudioBufferSourceNode {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  return source;
}

function filter(ctx: AudioContext, type: BiquadFilterType, frequency: number, q = 0.7) {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  return node;
}

/** A short burst with a fast attack and an exponential tail. */
function blip(
  ctx: AudioContext,
  out: AudioNode,
  at: number,
  source: AudioScheduledSourceNode,
  peak: number,
  length: number,
  through?: AudioNode,
) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  if (through) source.connect(through).connect(gain);
  else source.connect(gain);
  gain.connect(out);
  source.start(at);
  source.stop(at + length + 0.05);
}

function tone(ctx: AudioContext, type: OscillatorType, frequency: number) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = frequency;
  return osc;
}

/** Each synth schedules its sound and returns how long the story should wait for it. */
type Synth = (ctx: AudioContext, out: AudioNode, at: number) => number;

const CUES: Record<string, Synth> = {
  siren_fading(ctx, out, at) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.07, at + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 5);
    const low = filter(ctx, "lowpass", 1100);
    for (const detune of [0, 7]) {
      const osc = tone(ctx, "sawtooth", 420);
      osc.detune.value = detune;
      for (let t = 0; t < 5; t += 2.4) {
        osc.frequency.setValueAtTime(420, at + t);
        osc.frequency.linearRampToValueAtTime(610, at + t + 1.2);
        osc.frequency.linearRampToValueAtTime(420, at + t + 2.4);
      }
      osc.connect(low);
      osc.start(at);
      osc.stop(at + 5.1);
    }
    low.connect(gain).connect(out);
    return 1.6;
  },
  door_creak(ctx, out, at) {
    const osc = tone(ctx, "sawtooth", 70);
    osc.frequency.setValueAtTime(64, at);
    osc.frequency.linearRampToValueAtTime(96, at + 0.5);
    osc.frequency.linearRampToValueAtTime(78, at + 1.1);
    blip(ctx, out, at, osc, 0.05, 1.2, filter(ctx, "bandpass", 1300, 9));
    return 1;
  },
  limp_and_stick(ctx, out, at) {
    for (let i = 0; i < 3; i++) {
      const t = at + i * 1.15;
      blip(ctx, out, t, tone(ctx, "sine", 62), 0.32, 0.22);
      blip(ctx, out, t + 0.48, noise(ctx), 0.2, 0.06, filter(ctx, "bandpass", 1700, 5));
      blip(ctx, out, t + 0.48, tone(ctx, "triangle", 240), 0.12, 0.09);
    }
    return 3.5;
  },
  key_drop(ctx, out, at) {
    [0, 0.11, 0.19, 0.25].forEach((delay, i) =>
      blip(ctx, out, at + delay, tone(ctx, "sine", [3300, 4200, 2900, 3700][i]), 0.09 / (i + 1), 0.28),
    );
    return 0.5;
  },
  rice_grains_falling(ctx, out, at) {
    for (let i = 0; i < 46; i++) {
      const t = at + Math.random() * 1.7;
      blip(ctx, out, t, noise(ctx), 0.05 + Math.random() * 0.05, 0.02, filter(ctx, "highpass", 3200 + Math.random() * 2500));
    }
    return 2;
  },
  car_approaching(ctx, out, at) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.16, at + 2.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 4.2);
    const rumble = noise(ctx);
    const engine = tone(ctx, "sawtooth", 46);
    engine.frequency.linearRampToValueAtTime(58, at + 2.6);
    const low = filter(ctx, "lowpass", 190);
    rumble.connect(low);
    engine.connect(low);
    low.connect(gain).connect(out);
    for (const node of [rumble, engine]) {
      node.start(at);
      node.stop(at + 4.3);
    }
    return 1.8;
  },
  glass_set_down(ctx, out, at) {
    blip(ctx, out, at, tone(ctx, "sine", 2100), 0.1, 0.5);
    blip(ctx, out, at, tone(ctx, "sine", 3150), 0.05, 0.35);
    blip(ctx, out, at, tone(ctx, "sine", 90), 0.2, 0.12);
    return 0.9;
  },
};

/** Looping beds. Each returns a function that stops it. */
type Bed = (ctx: AudioContext, out: AudioNode) => () => void;

function rain(highpass: number, lowpass: number, level: number): Bed {
  return (ctx, out) => {
    const source = noise(ctx);
    const gain = ctx.createGain();
    gain.gain.value = level;
    source.connect(filter(ctx, "highpass", highpass)).connect(filter(ctx, "lowpass", lowpass)).connect(gain).connect(out);
    source.start();
    return () => source.stop();
  };
}

function every(ms: number, jitter: number, hit: (ctx: AudioContext, out: AudioNode, n: number) => void): Bed {
  return (ctx, out) => {
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      if (ctx.state === "running") hit(ctx, out, n++);
      timer = setTimeout(next, ms + Math.random() * jitter);
    };
    next();
    return () => clearTimeout(timer);
  };
}

const BEDS: Record<string, Bed> = {
  rain_on_shutters: rain(700, 6500, 0.11),
  rain_distant: rain(250, 1700, 0.09),
  rain_on_tin: rain(1800, 9000, 0.1),
  rain_dripping: every(700, 1500, (ctx, out) =>
    blip(ctx, out, ctx.currentTime, tone(ctx, "sine", 900 + Math.random() * 700), 0.05, 0.09),
  ),
  wall_clock: every(1000, 0, (ctx, out, n) =>
    blip(ctx, out, ctx.currentTime, noise(ctx), 0.09, 0.03, filter(ctx, "bandpass", n % 2 ? 2100 : 2700, 6)),
  ),
};

// ---------- public API ----------

let cueBus: GainNode | null = null;
function cueOut(ctx: AudioContext): AudioNode {
  if (!cueBus) {
    cueBus = ctx.createGain();
    cueBus.gain.value = 0.9;
    cueBus.connect(ctx.destination);
  }
  return cueBus;
}

/**
 * Plays a cue by name and resolves when the story may carry on.
 * Unknown or missing cues do nothing.
 */
export async function playCue(name: string | undefined): Promise<void> {
  const ctx = audioContext();
  if (!name || !ctx || ctx.state !== "running") return;
  let wait = 0;
  try {
    const buffer = await loadFile(name);
    if (buffer) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(cueOut(ctx));
      source.start();
      wait = Math.min(buffer.duration, 4);
    } else if (CUES[name]) {
      wait = CUES[name](ctx, cueOut(ctx), ctx.currentTime + 0.02);
    }
  } catch {
    return;
  }
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait * 1000));
}

let bedBus: GainNode | null = null;
let stopBeds: (() => void)[] = [];
let bedNames = "";

/** Replaces the looping background with these beds. Pass [] for silence. */
export function setAmbience(names: string[]): void {
  const ctx = audioContext();
  if (!ctx) return;
  const key = names.join(",");
  if (key === bedNames) return;
  bedNames = key;

  const oldBus = bedBus;
  const oldStops = stopBeds;
  if (oldBus) {
    oldBus.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => {
      for (const stop of oldStops) stop();
      oldBus.disconnect();
    }, 2000);
  }

  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.setTargetAtTime(1, ctx.currentTime, 0.6);
  bus.connect(ctx.destination);
  bedBus = bus;
  stopBeds = [];

  for (const name of names) {
    void loadFile(name).then((buffer) => {
      if (bedBus !== bus) return;
      if (buffer) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0.35;
        source.connect(gain).connect(bus);
        source.start();
        stopBeds.push(() => source.stop());
      } else if (BEDS[name]) {
        stopBeds.push(BEDS[name](ctx, bus));
      }
    });
  }
}
