import { chatJson, decide, type Language } from "@/lib/sarvam";
import {
  CHARACTERS,
  CLUES,
  CLUE_TEXT,
  IDEAS,
  MAX_QUESTIONS,
  PROOF,
  SUSPECTS,
  type Character,
  type Clue,
  type Ending,
  type HistoryLine,
  type Line,
  type Suspect,
} from "@/lib/story";

const STORY_EMOTIONS = [
  "calm",
  "happy",
  "sad",
  "angry",
  "fear",
  "confused",
  "whisper",
  "shout",
] as const satisfies readonly Line["emotion"][];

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

/** The scripts that the 11 languages are written in, apart from English. */
const SCRIPTS = [
  /\p{Script=Devanagari}/u,
  /\p{Script=Tamil}/u,
  /\p{Script=Telugu}/u,
  /\p{Script=Bengali}/u,
  /\p{Script=Gujarati}/u,
  /\p{Script=Kannada}/u,
  /\p{Script=Malayalam}/u,
  /\p{Script=Gurmukhi}/u,
  /\p{Script=Oriya}/u,
];

/**
 * After a change of language, the model sometimes goes on in the script of the
 * earlier lines. English words are fine in every language.
 */
function isWrittenIn(language: Language, texts: string[]): boolean {
  const { cast } = LANGUAGE[language];
  const others = SCRIPTS.filter((script) => !script.test(cast));
  return texts.every((text) => !others.some((script) => script.test(text)));
}

const CLUE_RULES: Record<Clue, string> = {
  torn_ticket:
    "Earned when the player asks chotu what he saw, noticed or found, or asks anyone about a ticket. chotu says that he found half of a torn first class ticket where the bag was, and saw the other half in meera's pocket.",
  red_thread:
    "Earned when the player asks about meera's clothes, dupatta or hands, or asks rao or chotu what they think of meera or notice about her. rao or chotu says that a red thread, like the red bag, is stuck on her dupatta.",
  wrong_time:
    "Earned when the player asks where or when meera boarded, or where she was before. Both speak: meera says she boarded at Andheri, and chotu says that he sold her chai at Dadar, much earlier.",
};

/** What a paper from the story means, for a player who has found its clue. */
const PAPER_FACTS: Partial<Record<Clue, string>> = {
  torn_ticket:
    "A torn first class ticket to Virar is meera's, because the other half was in her pocket. It is not the old man's ticket. meera answers first, nervous, with a weak excuse. Then rao or chotu does not believe her.",
  wrong_time:
    "chotu's chai book is honest, and chotu is proud of it. The lady in the yellow dupatta who bought chai at Dadar is meera, who said she boarded at Andheri. chotu answers first and points at that line. Then meera is nervous and makes a weak excuse.",
};

/** The cast in every script, and as Saaras sometimes writes them. */
const NAMES: Record<Character, string[]> = {
  rao: ["Rao"],
  meera: ["Meera", "Mira", "मिरा"],
  chotu: ["Chotu", "Chhotu", "छोटु"],
};
for (const { cast } of Object.values(LANGUAGE))
  cast
    .split(", ")
    .forEach((name, index) => NAMES[CHARACTERS[index]].push(name));

/** Words that can stand before the name of the person the player speaks to. */
const CALLS =
  /^(hey|hi|hello|ok|okay|so|and|now|tell|inspector|officer|sir|अरे|सुनो|और|इंस्पेक्टर|इन्स्पेक्टर|இன்ஸ்பெக்டர்|ఇన్‌స్పెక్టర్|ইন্সপেক্টর|ઇન્સ્પેક્ટર|ಇನ್ಸ್ಪೆಕ್ಟರ್|ഇൻസ്പെക്ടർ|ਇੰਸਪੈਕਟਰ|ଇନ୍ସପେକ୍ଟର)$/;

/**
 * Who the player speaks to, when that is clear: "Chotu, what did you see?" or
 * "Is Meera lying, Chotu?". A name in the middle is only talked about.
 */
function spokenTo(said: string): Character | undefined {
  const words =
    said.toLowerCase().match(/[\p{L}\p{M}\u200c\u200d'’]+|[,.!?।]/gu) ?? [];
  while (/^[,.!?।]$/.test(words.at(-1) ?? "")) words.pop();
  const named = (word?: string) =>
    CHARACTERS.find((id) =>
      NAMES[id].some((name) => name.toLowerCase() === word),
    );
  if (words.at(-2) === "," && named(words.at(-1))) return named(words.at(-1));
  const isCall = CALLS.test(words[0] ?? "") || words[2] === ",";
  return named(words[0]) ?? (isCall ? named(words[1]) : undefined);
}

/** What Rao says too often when he has nothing to add. */
const RAO_HABITS =
  /stay calm|fair question|\bproof\b|answer (now|her|him|the)|^(ask|rao,)/i;

/** Words in the subtitles that give a clue away. */
const CLUE_WORDS: Record<Clue, RegExp> = {
  torn_ticket: /(torn|half|piece).*ticket|ticket.*(torn|half|piece)/i,
  red_thread: /thread/i,
  wrong_time: /dh?adh?ar/i,
};

const ENDING_SCENES: Record<Ending, string> = {
  solved:
    "The detective accuses meera and has proof. Rao is on the detective's side. He speaks only to meera, to nobody else, and he arrests her himself. He puts the proof the detective found to her in his own words, with every fact kept right, and nothing else as proof. In lines, meera denies it to the end. Then she breaks down. In confession she stops denying it and says the opposite of all her earlier lines. It is one speech in three short sentences: 'Yes, I took the red bag.' Then one sad, human reason: she saw the money in it, and she owes three months of rent. Then she is sorry for the old man. She does not talk about tickets, threads, chai or stations.",
  no_proof:
    "The detective accuses meera without enough proof. Meera denies it. Rao says he cannot arrest anyone without proof, and she walks away free.",
  wrong_person:
    "The detective accuses chotu, who is innocent and hurt. Rao takes him away and closes the case. The real thief stays free, and nobody says who it is.",
  last_stop:
    "The train reaches Virar, the last stop. Everyone gets off and the bag is never found. Rao is angry that the case stays open. Nobody says who took it.",
};

/**
 * Leaves out who took the bag. A director who knows it hears an accusation in
 * every question to Meera, and lets the secret slip.
 */
function basePrompt(language: Language): string {
  const { name, cast } = LANGUAGE[language];
  const languageRule =
    language === "en-IN"
      ? "Indian English, the way people really talk. Every line is in English. No Hindi words, except chai and dupatta."
      : `${name}, the way people really talk. ${name} words in ${name} script, common English words in English letters. Never write ${name} words in English letters.`;
  return `You direct a live audio drama on the last Mumbai local train at night. The player is a detective, and the characters call them detective, never player. You write what the characters say back, never the player's words.

Characters
- rao: Inspector Rao, a man, a gruff railway policeman who leads the case with the player. He asks meera and chotu hard questions. He is not a suspect, and he does not know who the thief is. He came when the bag was already gone, so he never says that he saw somebody board, sit or take anything. He respects the detective, stands on their side, and never scolds or doubts them.
- meera: Meera, a woman, a nervous passenger. She says she did not take the bag, unless the scene says she confesses.
- chotu: Chotu, a boy, a cheeky young chai seller who notices everything. He is innocent.
- The red bag belongs to an old passenger in the next seat, who never speaks.
- Nobody on the train knows who took it.
- The train goes to Virar, and Virar is its last stop.

How to write lines
- Each character uses the grammar of their own gender. Rao and Chotu always speak as males, and Meera as a female.
- Characters talk out loud to the people around them. They never speak their thoughts. They call themselves I, never by their own name, and a line never starts with the name of its speaker.
- Nobody has seen the bag since it vanished. Do not invent evidence, such as cameras or witnesses.
- Short spoken lines, each under 90 characters. People on a train talk in short bursts. They never explain.
- Language: ${languageRule} The detective can change the language in the middle of the scene. Never go on in the language of earlier lines.
- Spell the names exactly like this: ${cast}.
- emotion: calm for most lines. Real people sound normal most of the time.
- Pick another emotion only when something just happened that causes it: fear when meera is caught in a lie, angry when someone is insulted, happy when chotu jokes. Use whisper only for a secret, and shout almost never.
- An emotion colours only the first sentence, so make that sentence short and full of the feeling.
- Rarely, a line may contain one of [LAUGH] [CRY] [SIGH] [COUGH] where that sound happens. No other tags or stage directions.
- english: the line translated to plain English for subtitles, without tags or ${name === "Indian English" ? "changes" : `${name} words`}.
- Reply with compact JSON on one line.`;
}

function transcript(history: HistoryLine[]): string {
  if (history.length === 0) return "";
  const lines = history.map(
    ({ who, text }) => `${who === "you" ? "detective" : who}: ${text}`,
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

const linesSchema = (maxItems: number) => ({
  type: "array",
  minItems: 1,
  maxItems,
  items: lineSchema(CHARACTERS),
});

/** A speaker's name in front of a line, as in a script: "Rao: Stop!" */
const SPEAKER = new RegExp(
  `^\\s*(?:${Object.values(LANGUAGE)
    .flatMap(({ cast }) => cast.split(", "))
    .join("|")})\\s*:\\s*`,
  "i",
);

/** Drops anything Bulbul would read aloud by mistake, such as "[pauses]". */
function cleanLines(lines: Line[]): Line[] {
  return lines
    .map((line) => ({
      ...line,
      text: line.text
        .replace(/\[(?!(?:LAUGH|CRY|SIGH|COUGH)\])[^\]]*\]|<[^>]*>/g, "")
        .replace(/[{}][\s,{}]*/g, " ")
        .replace(SPEAKER, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 400),
      english: line.english
        .replace(/\[[^\]]*\]|<[^>]*>/g, "")
        .replace(/[{}][\s,{}]*/g, " ")
        .replace(SPEAKER, "")
        .trim(),
    }))
    .filter(({ text }) => /\p{L}/u.test(text));
}

/** What the thief says at the end, in this order. */
const CONFESSION = [
  "i_took_the_red_bag",
  "i_saw_the_money_and_i_owe_three_months_of_rent",
  "i_am_sorry_for_the_old_man",
];
type Said = Pick<Line, "text" | "english">;

/** Splits at full stops, but "Yes!" and "I'm sorry." stay with what follows. */
function sentencesOf(text: string): string[] {
  const sentences: string[] = [];
  let start = "";
  for (const piece of text.trim().split(/(?<=[.!?।…])\s+/)) {
    start = `${start} ${piece}`.trim();
    if (start.split(/\s+/).length < 3) continue;
    sentences.push(start);
    start = "";
  }
  return start ? [...sentences, start] : sentences;
}

/** The model likes to go on after it said enough, and to repeat itself. */
function joinConfession(parts: string[]): string {
  const sentences = parts.flatMap((part, index) =>
    sentencesOf(part).slice(0, index === 1 ? 2 : 1),
  );
  return [...new Set(sentences)].join(" ");
}

const confessionSchema = {
  type: "object",
  additionalProperties: false,
  required: CONFESSION,
  properties: Object.fromEntries(
    CONFESSION.map((part) => [
      part,
      {
        type: "object",
        additionalProperties: false,
        required: ["text", "english"],
        properties: { text: { type: "string" }, english: { type: "string" } },
      },
    ]),
  ),
};

/** A scene is longer than an answer, so the next model waits longer too. */
const SCENE_MS = 4_500;

/** Plays a fixed scene: the opening or an ending. */
async function playScene(
  scene: string,
  language: Language,
  history: HistoryLine[],
  signal?: AbortSignal,
  confession = false,
): Promise<Line[]> {
  // Asked for in the prompt alone, the thief confesses only half the time.
  const extra = confession ? { confession: confessionSchema } : {};
  const reply = await chatJson<{
    lines: Line[];
    confession?: Record<string, Said>;
  }>(
    basePrompt(language),
    `${transcript(history)}Write this scene now, with every line in ${LANGUAGE[language].name}: ${scene}`,
    {
      type: "object",
      additionalProperties: false,
      required: ["lines", ...Object.keys(extra)],
      properties: { lines: linesSchema(3), ...extra },
    },
    {
      signal,
      nextAfter: SCENE_MS,
      isGood: ({ lines, confession }) =>
        isWrittenIn(
          language,
          [...lines, ...Object.values(confession ?? {})].map(
            ({ text }) => text,
          ),
        ),
    },
  );
  const lines = cleanLines(reply.lines);
  if (!reply.confession) return lines;
  const parts = CONFESSION.map((part) => reply.confession![part]);
  const last: Line = {
    character: "meera",
    emotion: "sad",
    text: joinConfession(parts.map(({ text }) => text)),
    english: joinConfession(parts.map(({ english }) => english)),
  };
  return [...lines, ...cleanLines([last])];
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
  const scene = `${ENDING_SCENES[ending]} Proof the detective found: ${proof || "none."}`;
  return playScene(scene, language, history, signal, ending === "solved");
}

/** Meera confesses only to enough proof. */
export function endingFor(suspect: Suspect, clues: Clue[]): Ending {
  if (suspect !== "meera") return "wrong_person";
  return clues.length >= PROOF ? "solved" : "no_proof";
}

export function isLastStop(asked: number): boolean {
  return asked >= MAX_QUESTIONS;
}

/** Null when Prism does not answer. The game goes on without it. */
const ask = (state: string, question: string, signal?: AbortSignal) =>
  decide(state, question, signal).catch((error) => {
    if (!signal?.aborted) console.error("Prism failed:", error);
    return null;
  });

/** Did the player agree to the arrest that the game asked about? */
export async function confirmsArrest(
  said: string,
  suspect: Suspect,
  signal?: AbortSignal,
): Promise<boolean> {
  const agrees = await ask(
    `A detective is asked: "Arrest ${suspect}? This ends the story." The detective replies: ${said}`,
    `Does the detective agree to arrest ${suspect} now? A new question or a wait is not a yes.`,
    signal,
  );
  return agrees ?? false;
}

/** The characters answer the player. */
export async function answer(
  said: string,
  language: Language,
  history: HistoryLine[],
  notFound: Clue[],
  /**
   * Set when the player shows a paper, with the clue it belongs to. Anyone can
   * bring a paper, so it earns no clue and nobody tells one.
   */
  paper: { clue?: Clue } | null,
  signal?: AbortSignal,
): Promise<{ lines: Line[]; clues: Clue[]; accuses: Suspect | null }> {
  const isPaper = paper !== null;
  const missing = isPaper ? [] : notFound;
  const clueRules = missing.map((clue) => `- ${clue}: ${CLUE_RULES[clue]}`);
  const found = CLUES.length - notFound.length;
  const first = isPaper ? undefined : spokenTo(said);
  const others = CHARACTERS.filter((id) => id !== first);
  // A question that the game itself suggested always earns its clue.
  const sure = missing.find((clue) => IDEAS[language][clue] === said);
  const system = `${basePrompt(language)}

Clues not found yet
${clueRules.join("\n") || "- none left"}

Fill the fields in this order
1. talking_to: who the player speaks to.
2. in_english: what the player says now, translated word for word.
3. kind: accusation only when the player states that someone is the thief or took the bag. "Tell the truth", "where is the bag?" and "did you take it?" are questions. A greeting, a name alone or a yes or no is small_talk.
4. accuses: the person the player calls the thief, even when speaking to someone else. Otherwise nobody. This is what the player says, not what is true.
5. clue: for a question, the one clue it earns. Otherwise none.
6. first_line: ${first ? `what ${first} answers.` : "the person asked answers."} It answers exactly what the player said.
7. next_lines: empty most of the time. One line when a second character has to speak for a clue, or has something new to say. Two lines only when rao is asked where meera boarded: first meera, then chotu.

Rules for the lines
- If clue is not none, the lines must say all of that clue out loud, clearly. chotu never says that he saw nothing.
- If clue is none, do not mention any clue.
- For a question or small_talk, rao does not ask for proof, and does not tell anyone to stay calm or to answer.
- For an accusation of meera or chotu, the person accused answers first, shocked. Then rao tells that person ${found >= PROOF ? "to answer, because the detective has asked a fair question" : "to stay calm, and asks the detective what the proof is"}.
- For an accusation of rao, rao is surprised and laughs it off, because he is the police. Then chotu makes a joke about it. Nobody talks about meera.${
    isPaper
      ? `

The detective holds up a paper for everyone to read. Write 2 lines by two different characters. The first one names one thing written on it, and the second one reacts to that. Nobody says that the paper is useless. A report about the lost bag blames nobody: rao reads what was inside, and somebody feels sorry for the old man.
${(paper.clue && PAPER_FACTS[paper.clue]) ?? ""}`
      : ""
  }`;

  // The director is good at who, and Prism at telling a question from a charge.
  const isAccusation = ask(
    `A detective in a train mystery says: ${said}`,
    "Does the detective state that a named person is the thief or took the bag? A question or a request for the truth is not a statement.",
    signal,
  );
  // The decisions come before the lines, so the lines follow them.
  const direct = () =>
    chatJson<{
      kind: "question" | "accusation" | "small_talk";
      accuses: Character | "nobody";
      clue: Clue | "none";
      first_line: Line;
      next_lines: Line[];
    }>(
      system,
      `${transcript(history)}The detective says now: ${said}\n\nEvery line answers in ${LANGUAGE[language].name}.`,
      {
        type: "object",
        additionalProperties: false,
        required: [
          "talking_to",
          "in_english",
          "kind",
          "accuses",
          "clue",
          "first_line",
          "next_lines",
        ],
        properties: {
          talking_to: {
            type: "string",
            enum: first ? [first] : [...CHARACTERS, "everyone"],
          },
          in_english: { type: "string" },
          kind: {
            type: "string",
            enum: ["question", "accusation", "small_talk"],
          },
          accuses: { type: "string", enum: [...CHARACTERS, "nobody"] },
          clue: { type: "string", enum: sure ? [sure] : [...missing, "none"] },
          first_line: lineSchema(first ? [first] : CHARACTERS),
          next_lines: {
            type: "array",
            maxItems: first === "rao" ? 2 : 1,
            items: lineSchema(others),
          },
        },
      },
      {
        signal,
        isGood: ({ first_line, next_lines }) =>
          isWrittenIn(
            language,
            [first_line, ...next_lines].map(({ text }) => text),
          ),
      },
    );

  const tells = (lines: Line[], clue: Clue) =>
    lines.some((line) => CLUE_WORDS[clue].test(line.english));
  type Reply = Awaited<ReturnType<typeof direct>>;
  /** Rao likes to ask for proof, also when nobody is accused. */
  const linesOf = ({ kind, clue, first_line, next_lines }: Reply) => [
    first_line,
    ...next_lines.filter(
      (line) =>
        kind === "accusation" ||
        isPaper ||
        line.character !== "rao" ||
        !RAO_HABITS.test(line.english) ||
        (clue !== "none" && tells([line], clue)),
    ),
  ];
  let reply = await direct();
  // Now and then nobody says the clue that the question earned.
  if (
    reply.kind === "question" &&
    reply.clue !== "none" &&
    !tells(linesOf(reply), reply.clue)
  )
    reply = await direct().catch((error) => {
      if (signal?.aborted) throw error;
      return reply; // Better than no answer at all.
    });
  const lines = linesOf(reply);

  // Rao can be blamed out loud, but he is not a suspect.
  const accuses =
    ((await isAccusation) ?? reply.kind === "accusation")
      ? (SUSPECTS.find((suspect) => suspect === reply.accuses) ?? null)
      : null;
  return {
    lines: cleanLines(lines),
    // Only what the player hears counts, also a clue that slips out by chance.
    clues: missing.filter((clue) => clue === sure || tells(lines, clue)),
    accuses,
  };
}
