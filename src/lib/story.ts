/** The parts of the story the browser may see. Secrets live in director.ts. */
import type { Emotion, Language } from "@/lib/sarvam";

export const CHARACTERS = ["rao", "meera", "chotu"] as const;
export type Character = (typeof CHARACTERS)[number];

/** Who the player can arrest. Rao is the inspector on the case. */
export const SUSPECTS = ["meera", "chotu"] as const satisfies Character[];
export type Suspect = (typeof SUSPECTS)[number];

export const CAST: Record<Character, { name: string; role: string }> = {
  rao: {
    name: "Inspector Rao",
    role: "Railway inspector",
  },
  meera: {
    name: "Meera",
    role: "Nervous passenger",
  },
  chotu: {
    name: "Chotu",
    role: "Chai seller",
  },
};

/** Voices that speak the language natively: Rao, Meera, Chotu. */
const VOICES: Record<Language, [rao: string, meera: string, chotu: string]> = {
  "hi-IN": ["mukul_hi_suspense", "sarika_hi_conversation", "vipul_hi_social"],
  "en-IN": [
    "girish_en_documentary",
    "simran_en_conversation",
    "dev_en_conversational",
  ],
  "ta-IN": [
    "gokul_ta_narration",
    "meenakshi_ta_narration",
    "vijay_ta_narration",
  ],
  "te-IN": [
    "tarun_te_narration",
    "kavitha_te_conversation",
    "charan_te_companion",
  ],
  "bn-IN": [
    "bimal_bn_suspense",
    "roopa_bn_conversational",
    "arnab_bn_conversation",
  ],
  "mr-IN": [
    "soham_mr_narration",
    "rupali_mr_stories",
    "nilesh_mr_conversation",
  ],
  "gu-IN": [
    "mukul_hi_suspense",
    "pooja_gu_conversational",
    "bhavik_gu_conversation",
  ],
  "kn-IN": [
    "prajwal_kn_narration",
    "chaitra_kn_conversation",
    "chetan_kn_conversation",
  ],
  "ml-IN": [
    "sreejith_ml_customer",
    "anagha_ml_companion",
    "midhun_ml_companion",
  ],
  "pa-IN": [
    "harpreet_pa_narration",
    "simran_hi_conversation",
    "jaspal_pa_banking",
  ],
  "od-IN": [
    "prasanta_or_documentary",
    "barsha_or_stories",
    "soumya_or_stories",
  ],
};

export function voiceFor(character: Character, language: Language): string {
  return VOICES[language][CHARACTERS.indexOf(character)];
}

export const CLUES = ["torn_ticket", "red_thread", "wrong_time"] as const;
export type Clue = (typeof CLUES)[number];

export const CLUE_TEXT: Record<Clue, { title: string; detail: string }> = {
  torn_ticket: {
    title: "Torn ticket",
    detail:
      "Half the ticket lay where the bag was. The other half of the ticket was in Meera's pocket.",
  },
  red_thread: {
    title: "Red thread",
    detail: "A thread from the red bag was stuck on Meera's dupatta.",
  },
  wrong_time: {
    title: "Two stories",
    detail: "Meera says she boarded at Andheri. Chotu sold her chai at Dadar.",
  },
};

/** Where to look for a clue that is not found yet. */
export const LEADS: Record<Clue, string> = {
  torn_ticket: "Somebody saw something",
  red_thread: "Look closely at their clothes",
  wrong_time: "Check where they got on",
};

/** Papers the player can show. Two of them come with a clue. */
export const PAPERS: { title: string; file: string; needs?: Clue }[] = [
  { title: "Lost bag report", file: "/papers/lost-bag.png" },
  {
    title: "Torn ticket",
    file: "/papers/torn-ticket.png",
    needs: "torn_ticket",
  },
  {
    title: "Chotu's chai book",
    file: "/papers/chai-book.png",
    needs: "wrong_time",
  },
];

/** Ideas for a player who does not know what to ask. Each one can earn a clue. */
export const IDEAS: Record<Language, Record<Clue, string>> = {
  "hi-IN": {
    torn_ticket: "छोटू, तुमने क्या देखा?",
    red_thread: "छोटू, मीरा के दुपट्टे पर क्या लगा है?",
    wrong_time: "मीरा, तुम किस station से चढ़ी थी?",
  },
  "en-IN": {
    torn_ticket: "Chotu, what did you see?",
    red_thread: "Chotu, what is that on Meera's dupatta?",
    wrong_time: "Meera, where did you get on?",
  },
  "ta-IN": {
    torn_ticket: "சோட்டு, நீ என்ன பார்த்த?",
    red_thread: "சோட்டு, மீரா dupatta-ல என்ன ஒட்டியிருக்கு?",
    wrong_time: "மீரா, நீங்க எந்த station-ல ஏறினீங்க?",
  },
  "te-IN": {
    torn_ticket: "ఛోటూ, నువ్వు ఏం చూశావు?",
    red_thread: "ఛోటూ, మీరా dupatta మీద ఏముంది?",
    wrong_time: "మీరా, మీరు ఏ station-లో ఎక్కారు?",
  },
  "bn-IN": {
    torn_ticket: "ছোটু, তুমি কী দেখেছ?",
    red_thread: "ছোটু, মীরার ওড়নায় কী লেগে আছে?",
    wrong_time: "মীরা, আপনি কোন station থেকে উঠেছেন?",
  },
  "mr-IN": {
    torn_ticket: "छोटू, तू काय पाहिलंस?",
    red_thread: "छोटू, मीराच्या ओढणीला काय लागलंय?",
    wrong_time: "मीरा, तुम्ही कोणत्या station वर चढलात?",
  },
  "gu-IN": {
    torn_ticket: "છોટુ, તેં શું જોયું?",
    red_thread: "છોટુ, મીરાના દુપટ્ટા પર શું લાગ્યું છે?",
    wrong_time: "મીરા, તમે કયા station થી ચઢ્યાં?",
  },
  "kn-IN": {
    torn_ticket: "ಛೋಟು, ನೀನು ಏನು ನೋಡಿದೆ?",
    red_thread: "ಛೋಟು, ಮೀರಾ dupatta ಮೇಲೆ ಏನಿದೆ?",
    wrong_time: "ಮೀರಾ, ನೀವು ಯಾವ station-ನಲ್ಲಿ ಹತ್ತಿದ್ರಿ?",
  },
  "ml-IN": {
    torn_ticket: "ഛോട്ടു, നീ എന്താ കണ്ടത്?",
    red_thread: "ഛോട്ടു, മീരയുടെ dupatta-യിൽ എന്താ?",
    wrong_time: "മീര, നിങ്ങൾ ഏത് station-ൽ നിന്നാ കയറിയത്?",
  },
  "pa-IN": {
    torn_ticket: "ਛੋਟੂ, ਤੂੰ ਕੀ ਦੇਖਿਆ?",
    red_thread: "ਛੋਟੂ, ਮੀਰਾ ਦੀ ਚੁੰਨੀ 'ਤੇ ਕੀ ਲੱਗਿਆ ਹੈ?",
    wrong_time: "ਮੀਰਾ, ਤੁਸੀਂ ਕਿਹੜੇ station ਤੋਂ ਚੜ੍ਹੇ ਸੀ?",
  },
  "od-IN": {
    torn_ticket: "ଛୋଟୁ, ତୁମେ କଣ ଦେଖିଲ?",
    red_thread: "ଛୋଟୁ, ମୀରାଙ୍କ ଓଢ଼ଣୀରେ କଣ ଲାଗିଛି?",
    wrong_time: "ମୀରା, ଆପଣ କେଉଁ station ରୁ ଚଢ଼ିଲେ?",
  },
};

/** Clues that are enough to prove it. */
export const PROOF = 2;

export const LANGUAGE_NAMES: Record<Language, string> = {
  "hi-IN": "हिन्दी",
  "en-IN": "English",
  "ta-IN": "தமிழ்",
  "te-IN": "తెలుగు",
  "bn-IN": "বাংলা",
  "mr-IN": "मराठी",
  "gu-IN": "ગુજરાતી",
  "kn-IN": "ಕನ್ನಡ",
  "ml-IN": "മലയാളം",
  "pa-IN": "ਪੰਜਾਬੀ",
  "od-IN": "ଓଡ଼ିଆ",
};

/** Western line stops after Andheri. Every question moves the train one stop. */
export const STATIONS = [
  "Jogeshwari",
  "Ram Mandir",
  "Goregaon",
  "Malad",
  "Kandivali",
  "Borivali",
  "Dahisar",
  "Mira Road",
  "Bhayandar",
  "Naigaon",
  "Vasai Road",
  "Nalasopara",
  "Virar",
] as const;
export const MAX_QUESTIONS = STATIONS.length - 1;

export type Ending = "solved" | "no_proof" | "wrong_person" | "last_stop";

export type Line = {
  character: Character;
  /** Most lines are calm. An emotion colours the first sentence only. */
  emotion: Emotion | "calm";
  text: string;
  /** English subtitle. */
  english: string;
};
export type HistoryLine = { who: Character | "you"; text: string };

/** The largest photo or PDF the player can show. */
export const MAX_PAPER_BYTES = 4_000_000;

/** Tomorrow's front page about the case. */
export type Newspaper = {
  headline: string;
  subhead: string;
  story: string[];
  quote: string;
  quote_by: string;
  brief_title: string;
  brief: string;
  advert: string;
};

export type TurnRequest = {
  language: Language;
  history: HistoryLine[];
  clues: Clue[];
  /** Questions asked before this turn. */
  asked: number;
  action:
    | { type: "start" }
    /** Leave `text` out when the turn carries recorded audio. */
    | {
        type: "say";
        text?: string;
        /** The arrest that the game is asking the player about. */
        confirming?: Suspect;
        /** The clue that the paper in this turn belongs to. */
        paperOf?: Clue;
      }
    | { type: "accuse"; suspect: Suspect };
};

export type TurnResponse = {
  /** What the player said. Empty when Saaras heard nothing. */
  heard: string;
  /** The language of the player's words, and of the lines. */
  language: Language;
  lines: Line[];
  /** Clues found in this turn. */
  clues: Clue[];
  /** The player seems to accuse someone. The UI asks before it ends the story. */
  accuses: Suspect | null;
  ending: Ending | null;
};
