import type { AsyncAudioInterface } from "@sarvam/voice-agents-sdk/browser";
import type { Language } from "@/lib/sarvam";

const LANGUAGE = {
  "hi-IN": "Hindi",
  "en-IN": "English",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "bn-IN": "Bengali",
  "mr-IN": "Marathi",
  "gu-IN": "Gujarati",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "pa-IN": "Punjabi",
  "od-IN": "Odia",
} as const satisfies Record<Language, string>;

const SAMPLE_RATE = 16_000;
const ANSWER_MS = 10_000;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** The browser or the player refused the mic. */
export class MicError extends Error {}

/**
 * Calls Savita, our Sarvam voice agent, for one hint. Resolves when the call is
 * over. Rejects when she does not answer. Abort the signal to hang up. She has
 * her own mic and speaker, so keep the game's mic closed during the call.
 */
export async function callControlRoom(
  language: Language,
  signal: AbortSignal,
  onLine: (who: "you" | "savita", text: string) => void,
  /** Tells when her voice starts and stops. */
  onTalk: (talking: boolean) => void,
): Promise<void> {
  // Loaded on the first call only. Most games never need it.
  const {
    AgentState,
    BrowserAudioInterface,
    ConversationAgent,
    InteractionType,
  } = await import("@sarvam/voice-agents-sdk/browser");
  if (signal.aborted) return;

  const hungUp = new Promise<void>((resolve) =>
    signal.addEventListener("abort", () => resolve(), { once: true }),
  );
  let savitaHangsUp = () => {};
  const savitaHungUp = new Promise<void>((resolve) => {
    savitaHangsUp = resolve;
  });
  let micOpens = () => {};
  let micFails: (reason: unknown) => void = () => {};
  const micReady = new Promise<void>((resolve, reject) => {
    micOpens = resolve;
    micFails = reject;
  });
  let savitaAnswers = () => {};
  const savitaAnswered = new Promise<void>((resolve) => {
    savitaAnswers = resolve;
  });
  const answered = Promise.all([micReady, savitaAnswered]);
  answered.catch(() => {}); // The mic can fail after the player hung up.

  /** The SDK does not tell us when the mic is ready, blocked, or late. */
  class Phone extends BrowserAudioInterface {
    talksUntil = 0;
    private speaker = new AudioContext({ sampleRate: SAMPLE_RATE });
    private volume = this.newVolume();
    private endsAt = 0;
    private quiet?: ReturnType<typeof setTimeout>;

    async start(...args: Parameters<AsyncAudioInterface["start"]>) {
      try {
        await super.start(...args);
        micOpens();
      } catch (error) {
        micFails(new MicError("No mic", { cause: error }));
      }
      if (over) await this.stop(); // The mic opened after the call was over.
    }

    /**
     * The SDK changes the sample rate of every small chunk on its own, which
     * clicks at each joint. Here the browser does it once, for the whole voice.
     */
    async output(audio: Uint8Array) {
      if (over || audio.length < 2) return;
      const { speaker } = this;
      if (speaker.state === "suspended") await speaker.resume();
      const view = new DataView(audio.buffer, audio.byteOffset);
      const buffer = speaker.createBuffer(1, audio.length >> 1, SAMPLE_RATE);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = view.getInt16(i * 2, true) / 32768;
      const source = speaker.createBufferSource();
      source.buffer = buffer;
      source.connect(this.volume);
      if (this.endsAt < speaker.currentTime)
        // Her voice stops for 0.3 s after the first chunk, and then arrives a
        // little slower than she talks. This head start hides both.
        this.endsAt =
          Math.ceil((speaker.currentTime + 0.6) * SAMPLE_RATE) / SAMPLE_RATE;
      source.start(this.endsAt);
      this.endsAt += buffer.duration;

      const ms = (this.endsAt - speaker.currentTime) * 1000;
      this.talksUntil = Date.now() + ms;
      onTalk(true);
      clearTimeout(this.quiet);
      this.quiet = setTimeout(() => onTalk(false), ms);
    }

    interrupt() {
      // Fades out, because a sudden stop clicks too.
      this.volume.gain.setTargetAtTime(0, this.speaker.currentTime, 0.008);
      this.volume = this.newVolume();
      this.endsAt = 0;
      this.talksUntil = 0;
      clearTimeout(this.quiet);
      onTalk(false);
    }

    async stop() {
      await super.stop();
      await wait(50); // The fade needs a moment.
      await this.speaker.close().catch(() => {}); // Closed already.
    }

    private newVolume() {
      const volume = this.speaker.createGain();
      volume.connect(this.speaker.destination);
      return volume;
    }
  }

  let over = false;
  const phone = new Phone();
  const agent = new ConversationAgent({
    baseUrl: "/api/control-room/", // Our server adds the key and the real ids.
    apiKey: "on-the-server",
    config: {
      org_id: "kahani",
      workspace_id: "kahani",
      app_id: "control-room",
      user_identifier: "player",
      user_identifier_type: "custom",
      interaction_type: InteractionType.CALL,
      input_sample_rate: SAMPLE_RATE,
      output_sample_rate: SAMPLE_RATE,
      // The SDK does not export its language enum. The values are plain names.
      initial_language_name: LANGUAGE[language] as never,
    },
    audioInterface: phone,
    transcriptCallback: async ({ role, content }) => {
      if (!over) onLine(role === "user" ? "you" : "savita", content);
    },
    stateCallback: (state) => {
      if (state === AgentState.CONNECTED) savitaAnswers();
    },
    endCallback: async () => savitaHangsUp(),
  });

  const started = agent.start();
  try {
    await Promise.race([started, hungUp]);
    if (signal.aborted) return;
    const ended = Promise.race([savitaHungUp, agent.waitForDisconnect()]);
    const noAnswer = Promise.race([ended, wait(ANSWER_MS)]).then(() => {
      throw new Error("No answer");
    });
    await Promise.race([answered, hungUp, noAnswer]);
    await Promise.race([ended, hungUp]);
    // Her last words can still be playing when the line closes.
    const left = Math.max(0, phone.talksUntil - Date.now());
    await Promise.race([wait(left), hungUp]);
  } finally {
    over = true;
    // Only this closes her mic. A call that is still being set up closes later.
    void started.catch(() => {}).then(() => agent.stop());
  }
}
