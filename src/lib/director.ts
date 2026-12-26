import { chatJson, type Emotion, type Language } from "@/lib/sarvam";
import {
  CHARACTERS,
  CLUES,
  CLUE_TEXT,
  MAX_QUESTIONS,
  type Character,
  type Clue,
  type Ending,
  type HistoryLine,
  type Line,
} from "@/lib/story";

const STORY_EMOTIONS = [
  "happy",
  "sad",
  "angry",
  "fear",
  "confused",
  "whisper",
  "shout",
] as const satisfies readonly Emotion[];

/** Language name for the prompt, and how the cast is spelled in its script. */
const LANGUAGE: Record<Language, { name: string; cast: string }> = {
  "hi-IN": { name: "Hindi", cast: "राव, मीरा, छोटू" },
  "en-IN": { name: "Indian English", cast: "Rao, Meera, Chotu" },
  "ta-IN": { name: "Tamil", cast: "ராவ், மீரா, சோட்டு" },
  "te-IN": { name: "Telugu", cast: "రావు, మీరా, ఛోటూ" },
  "bn-IN": { name: "Bengali", cast: "রাও, মীরা, ছোটু" },
  "mr-IN": { name: "Marathi", cast: "राव, मीरा, छोटू" },
  "gu-IN": { name: "Gujarati", cast: "રાવ, મીરા, છોટુ" },
  "kn-IN": { name: "Kannada", cast: "ರಾವ್, ಮೀರಾ, ಛೋಟು" },
  "ml-IN": { name: "Malayalam", cast: "റാവു, മീര, ഛോട്ടു" },
  "pa-IN": { name: "Punjabi", cast: "ਰਾਓ, ਮੀਰਾ, ਛੋਟੂ" },
  "od-IN": { name: "Odia", cast: "ରାଓ, ମୀରା, ଛୋଟୁ" },
};

const CLUE_RULES: Record<Clue, string> = {
  torn_ticket:
    "chotu picked up half of a torn first class ticket where the bag was. Earned when the player asks chotu what he saw or found.",
  red_thread:
    "a red thread is stuck on rao's sleeve, and chotu or meera points at it. Earned when the player asks about rao, his clothes or his sleeve.",
  wrong_time:
    "rao says he boarded at Andheri, and meera answers that she saw him at Dadar, much earlier. Both must speak. Earned when the player asks where or when rao boarded.",
};

const ENDING_SCENES: Record<Ending, string> = {
  solved:
    "The player accuses rao and has proof. Someone names the proof the player found, and nothing else as proof. In lines, rao angrily denies it to the end. Then he breaks down, and in confession he admits in plain words that he took the red bag.",
  no_proof:
    "The player accuses rao without enough proof. Rao laughs it off and walks away free. Chotu says quietly that proof was needed.",
  wrong_person:
    "The player accuses an innocent person, who is hurt. Rao is pleased and closes the case. The real thief stays free, and nobody says who it is.",
  last_stop:
    "The train reaches Virar, the last stop. Everyone gets off and the bag is never found. Meera is heartbroken. Nobody says who took it.",
};

function basePrompt(language: Language): string {
  const { name, cast } = LANGUAGE[language];
  return `You direct a live audio drama on the last Mumbai local train at night. The player is a detective. You write what the characters say back, never the player's words.

Characters
- rao: Inspector Rao, gruff policeman in a hurry to close the case. He secretly took the bag. Unless the scene says he confesses, he denies it, and he never says, whispers or hints that he took it.
- meera: Meera, a nervous passenger. Her red bag is missing.
- chotu: Chotu, a cheeky young chai seller who notices everything.

How to write lines
- Characters talk out loud to the people around them. They never speak their thoughts.
- Nobody has seen the bag since it vanished. Do not invent evidence, such as cameras or witnesses.
- 1 to 3 short spoken lines, each under 120 characters.
- Language: ${name}, the way people really talk. ${name} words in ${name} script, common English words in English letters. Never write ${name} words in English letters.
- Spell the names exactly like this: ${cast}.
- Pick the emotion a stage actor would play for each line. Vary it between lines. Use shout only for real shouting.
- A line may contain one of [LAUGH] [CRY] [SIGH] [COUGH] where that sound happens. No other tags or stage directions.
- english: the line translated to plain English for subtitles, without tags or ${name === "Indian English" ? "changes" : `${name} words`}.
- Reply with compact JSON on one line.`;
}

function transcript(history: HistoryLine[]): string {
  if (history.length === 0) return "";
  const lines = history.map(
    ({ who, text }) => `${who === "you" ? "player" : who}: ${text}`,
  );
  return `Scene so far\n${lines.join("\n")}\n\n`;
}

const lineSchema = (characters: readonly Character[]) => ({
  type: "object",
  additionalProperties: false,
  required: ["character", "emotion", "text", "english"],
  properties: {
    character: { type: "string", enum: characters },
    emotion: { type: "string", enum: STORY_EMOTIONS },
    text: { type: "string" },
    english: { type: "string" },
  },
});

const linesSchema = {
  type: "array",
  minItems: 1,
  maxItems: 3,
  items: lineSchema(CHARACTERS),
};

/** Drops anything Bulbul would read aloud by mistake, such as "[pauses]". */
function cleanLines(lines: Line[]): Line[] {
  return lines
    .map((line) => ({
      ...line,
      text: line.text
        .replace(/\[(?!(?:LAUGH|CRY|SIGH|COUGH)\])[^\]]*\]|<[^>]*>/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 400),
      english: line.english.replace(/\[[^\]]*\]|<[^>]*>/g, "").trim(),
    }))
    .filter(({ text }) => /\p{L}/u.test(text));
}

/** Plays a fixed scene: the opening or an ending. */
async function playScene(
  scene: string,
  language: Language,
  history: HistoryLine[],
  signal?: AbortSignal,
  confession = false,
): Promise<Line[]> {
  // Asked for in the prompt alone, Rao confesses only half the time.
  const extra = confession ? { confession: lineSchema(["rao"]) } : {};
  const reply = await chatJson<{ lines: Line[]; confession?: Line }>(
    basePrompt(language),
    `${transcript(history)}Write this scene now: ${scene}`,
    {
      type: "object",
      additionalProperties: false,
      required: ["lines", ...Object.keys(extra)],
      properties: { lines: linesSchema, ...extra },
    },
    signal,
  );
  const last = reply.confession ? [reply.confession] : [];
  return cleanLines([...reply.lines, ...last]);
}

export function playOpening(language: Language, signal?: AbortSignal) {
  return playScene(
    "The train has just left Andheri. Meera finds that her red bag is gone and panics. Rao says it is a small matter. Chotu whispers to the detective that he saw something, but does not say what or who. Nobody accuses or suspects anyone. Do not reveal any clue.",
    language,
    [],
    signal,
  );
}

export function playEnding(
  ending: Ending,
  language: Language,
  history: HistoryLine[],
  clues: Clue[],
  signal?: AbortSignal,
) {
  const proof = clues.map((clue) => CLUE_TEXT[clue].detail).join(" ");
  const scene = `${ENDING_SCENES[ending]} Proof the player found: ${proof || "none."}`;
  return playScene(scene, language, history, signal, ending === "solved");
}

/** Two clues are enough proof to arrest Rao. */
export function endingFor(suspect: Character, clues: Clue[]): Ending {
  if (suspect !== "rao") return "wrong_person";
  return clues.length >= 2 ? "solved" : "no_proof";
}

export function isLastStop(asked: number): boolean {
  return asked >= MAX_QUESTIONS;
}

/** The characters answer the player. */
export async function answer(
  said: string,
  language: Language,
  history: HistoryLine[],
  missing: Clue[],
  signal?: AbortSignal,
): Promise<{ lines: Line[]; clues: Clue[]; accuses: Character | null }> {
  const clueRules = missing.map((clue) => `- ${clue}: ${CLUE_RULES[clue]}`);
  const system = `${basePrompt(language)}

Clues not found yet
${clueRules.join("\n") || "- none left"}

Fill the fields in this order
1. talking_to: who the player speaks to.
2. asks_about: the topic in a few English words.
3. accuses: the character the player clearly names as the thief, even when speaking to someone else. A question like "did you take it?" is not an accusation. Use nobody.
4. clue: the one clue this question earns, or none. A greeting, a name alone or a yes or no earns none.
5. lines: the person asked answers first. If clue is not none, the lines must say that clue out loud. If clue is none, do not mention any clue.
6. clues_told: every clue from the list above that your lines tell the player.`;

  // The decisions come before the lines, so the lines follow them.
  const reply = await chatJson<{
    accuses: Character | "nobody";
    clue: Clue | "none";
    lines: Line[];
    clues_told: Clue[];
  }>(
    system,
    `${transcript(history)}The player says now: ${said}`,
    {
      type: "object",
      additionalProperties: false,
      required: ["talking_to", "asks_about", "accuses", "clue", "lines", "clues_told"],
      properties: {
        talking_to: { type: "string", enum: [...CHARACTERS, "everyone"] },
        asks_about: { type: "string" },
        accuses: { type: "string", enum: [...CHARACTERS, "nobody"] },
        clue: { type: "string", enum: [...missing, "none"] },
        lines: linesSchema,
        clues_told: {
          type: "array",
          maxItems: CLUES.length,
          items: { type: "string", enum: [...missing, "none"] },
        },
      },
    },
    signal,
  );

  return {
    lines: cleanLines(reply.lines),
    // Characters sometimes let a second clue slip. The board has to show it too.
    clues: missing.filter(
      (clue) => clue === reply.clue || reply.clues_told.includes(clue),
    ),
    accuses: reply.accuses === "nobody" ? null : reply.accuses,
  };
}
