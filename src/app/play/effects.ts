/** Short sounds for what happens in the scene. All of them are CC0. */

/** How loud each one plays. */
const SOUNDS = {
  cloth: 0.3,
  clue: 0.3,
  cuffs: 0.4,
  heart: 0.5,
  latch: 0.3,
  lost: 0.35,
  page: 0.4,
  paper: 0.35,
  pencil: 0.25,
  riser: 0.25,
  solved: 0.35,
  stamp: 0.5,
} as const;
export type Effect = keyof typeof SOUNDS;

export class Effects {
  private readonly loaded = new Map<Effect, AudioBuffer>();
  on = true;

  constructor(
    private readonly context: AudioContext,
    private readonly out: AudioNode,
  ) {
    for (const name of Object.keys(SOUNDS) as Effect[])
      void this.load(name).catch(() => {}); // The game is fine without it.
  }

  private async load(name: Effect) {
    const response = await fetch(`/sfx/${name}.mp3`);
    if (!response.ok) return;
    const data = await response.arrayBuffer();
    this.loaded.set(name, await this.context.decodeAudioData(data));
  }

  play(name: Effect, delay = 0) {
    const buffer = this.loaded.get(name);
    const { context } = this;
    if (!buffer || !this.on || context.state !== "running") return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const volume = context.createGain();
    volume.gain.value = SOUNDS[name];
    source.connect(volume).connect(this.out);
    source.start(context.currentTime + delay);
  }

  /** A tap on thin metal: the kettle, the fan or a lamp. */
  ping(pitch: number) {
    const { context } = this;
    if (!this.on || context.state !== "running") return;
    const now = context.currentTime;
    for (const [ratio, level] of [
      [1, 0.03],
      [2.76, 0.016],
      [5.4, 0.008],
    ]) {
      const tone = context.createOscillator();
      tone.frequency.value = pitch * ratio;
      const volume = context.createGain();
      volume.gain.setValueAtTime(level, now);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.6 / ratio);
      tone.connect(volume).connect(this.out);
      tone.start(now);
      tone.stop(now + 0.7);
    }
  }
}
