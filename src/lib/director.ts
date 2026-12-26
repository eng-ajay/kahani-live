import { chatJson, type Emotion, type Language } from "@/lib/sarvam";
import {
  CHARACTERS,
  CLUES,
  CLUE_TEXT,
  MAX_QUESTIONS,
  SUSPECTS,
  type Character,
  type Clue,
  type Ending,
  type HistoryLine,
  type Line,
  type Suspect,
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
    "chotu found half of a torn first class ticket where the bag was, and saw the other half in meera's pocket. Earned when the player asks chotu what he saw or found, or asks anyone about a ticket.",
  red_thread:
    "a red thread from the bag is stuck on meera's dupatta, and rao or chotu points at it. Earned when the player asks about meera's clothes, dupatta or hands, or asks rao or chotu what they think of meera or notice about her.",
  wrong_time:
    "meera says she boarded at Andheri, and chotu answers that he sold her chai at Dadar, much earlier. Both must speak. Earned when the player asks where or when meera boarded, or where she was before.",
};

const ENDING_SCENES: Record<Ending, string> = {
  solved:
    "The player accuses meera and has proof. Rao puts the proof the player found to her, and nothing else as proof. In lines, meera denies it to the end. Then she breaks down, and in confession she admits in plain words that she took the red bag.",
  no_proof:
    "The player accuses meera without enough proof. Meera denies it. Rao says he cannot arrest anyone without proof, and she walks away free.",
  wrong_person:
    "The player accuses chotu, who is innocent and hurt. Rao takes him away and closes the case. The real thief stays free, and nobody says who it is.",
  last_stop:
    "The train reaches Virar, the last stop. Everyone gets off and the bag is never found. Rao is angry that the case stays open. Nobody says who took it.",
};

/**
 * Leaves out who took the bag. A director who knows it hears an accusation in
 * every question to Meera, and lets the secret slip.
 */
function basePrompt(language: Language): string {
  const { name, cast } = LANGUAGE[language];
  return `You direct a live audio drama on the last Mumbai local train at night. The player is a detective, and the characters call them detective, never player. You write what the characters say back, never the player's words.

Characters
- rao: Inspector Rao, a gruff railway policeman who leads the case with the player. He asks meera and chotu hard questions. He is not a suspect, and he does not know who the thief is.
- meera: Meera, a nervous passenger. She says she did not take the bag, unless the scene says she confesses.
- chotu: Chotu, a cheeky young chai seller who notices everything. He is innocent.
- The red bag belongs to an old passenger in the next seat, who never speaks.
- Nobody on the train knows who took it.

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
  // Asked for in the prompt alone, the thief confesses only half the time.
  const extra = confession ? { confession: lineSchema(["meera"]) } : {};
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
    "The train has just left Andheri. An old passenger's red bag has vanished. Rao announces it, says nobody gets off, and asks the detective to help him question people. Meera says nervously that she knows nothing. Chotu whispers to the detective that he saw something, but does not say what or who. Nobody accuses or suspects anyone. Do not reveal any clue.",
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

/** Two clues are enough proof to arrest Meera. */
export function endingFor(suspect: Suspect, clues: Clue[]): Ending {
  if (suspect !== "meera") return "wrong_person";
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
): Promise<{ lines: Line[]; clues: Clue[]; accuses: Suspect | null }> {
  const clueRules = missing.map((clue) => `- ${clue}: ${CLUE_RULES[clue]}`);
  const system = `${basePrompt(language)}

Clues not found yet
${clueRules.join("\n") || "- none left"}

Fill the fields in this order
1. talking_to: who the player speaks to.
2. in_english: what the player says now, translated word for word.
3. kind: accusation only when the player states that someone is the thief or took the bag. "Tell the truth", "where is the bag?" and "did you take it?" are questions. A greeting, a name alone or a yes or no is small_talk.
4. accuses: for an accusation, the person the player names, even when speaking to someone else. Otherwise nobody. This is what the player says, not what is true.
5. clue: for a question, the one clue it earns. Otherwise none.
6. lines: the person asked answers first. If clue is not none, the lines must say that clue out loud. If clue is none, do not mention any clue.
7. clues_told: every clue from the list above that your lines tell the player.`;

  // The decisions come before the lines, so the lines follow them.
  const reply = await chatJson<{
    kind: "question" | "accusation" | "small_talk";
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
      required: [
        "talking_to",
        "in_english",
        "kind",
        "accuses",
        "clue",
        "lines",
        "clues_told",
      ],
      properties: {
        talking_to: { type: "string", enum: [...CHARACTERS, "everyone"] },
        in_english: { type: "string" },
        kind: {
          type: "string",
          enum: ["question", "accusation", "small_talk"],
        },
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

  // Rao can be blamed out loud, but he is not a suspect.
  const accuses =
    (reply.kind === "accusation" &&
      SUSPECTS.find((suspect) => suspect === reply.accuses)) ||
    null;
  return {
    lines: cleanLines(reply.lines),
    // Characters sometimes let a second clue slip. The board has to show it too.
    clues: missing.filter(
      (clue) =>
        (clue === reply.clue && reply.kind === "question") ||
        reply.clues_told.includes(clue),
    ),
    accuses,
  };
}
