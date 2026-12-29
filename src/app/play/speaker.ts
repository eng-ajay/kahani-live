const METER = `registerProcessor("meter", class extends AudioWorkletProcessor {
  sum = 0;
  count = 0;
  listeners = [];
  constructor() {
    super();
    this.port.onmessage = ({ data }) => this.listeners = [data];
  }
  process([[channel]]) {
    if (channel) for (const value of channel) this.sum += value * value;
    this.count += 128;
    if (this.count >= 512) {
      const level = Math.sqrt(this.sum / this.count);
      for (const port of this.listeners) port.postMessage(level);
      this.sum = this.count = 0;
    }
    return true;
  }
});`;

/** Adds a piece of code that runs on the audio thread. */
export async function addWorklet(context: AudioContext, code: string) {
  const url = URL.createObjectURL(
    new Blob([code], { type: "text/javascript" }),
  );
  await context.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);
}

/**
 * Everything the game plays goes through here: the voices, the train and the
 * effects. So the mic can always know what comes out of the speaker.
 */
export class Speaker {
  readonly voices: AudioNode;
  /** The train and the short effects. They go quiet while the player talks. */
  readonly effects: GainNode;
  private readonly all: GainNode;
  private readonly meter: Promise<AudioWorkletNode>;

  constructor(private readonly context: AudioContext) {
    this.all = context.createGain();
    this.all.connect(context.destination);
    this.voices = this.all;
    this.effects = context.createGain();
    this.effects.connect(this.all);
    this.meter = addWorklet(context, METER).then(() => {
      const meter = new AudioWorkletNode(context, "meter", {
        numberOfOutputs: 0,
      });
      this.all.connect(meter);
      return meter;
    });
    this.meter.catch(() => {}); // `listen` reports it.
  }

  /**
   * How loud the game is, about 50 times a second. The port goes straight to
   * the audio thread of the mic, so a page that is busy cannot delay it.
   */
  async listen(): Promise<MessagePort> {
    const { port1, port2 } = new MessageChannel();
    (await this.meter).port.postMessage(port1, [port1]);
    return port2;
  }

  /** Also cuts off what is still ringing, so it never gets into a clip. */
  hush(quiet: boolean) {
    const { gain } = this.effects;
    gain.setTargetAtTime(
      quiet ? 0 : 1,
      this.context.currentTime,
      quiet ? 0.015 : 0.25,
    );
  }
}
