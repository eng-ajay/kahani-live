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
  "hi-IN": ["mukul_hi_suspense", "simran_hi_conversation", "chirag_hi_social"],
  "en-IN": [
    "rustom_en_suspense",
    "simran_en_conversation",
    "dev_en_conversational",
  ],
  "ta-IN": ["aravind_ta_suspense", "nila_ta_customer", "vijay_ta_narration"],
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
    detail: "From the bag. It was stuck on Meera's dupatta.",
  },
  wrong_time: {
    title: "Two stories",
    detail: "Meera says she boarded at Andheri. Chotu sold her chai at Dadar.",
  },
};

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
      }
    | { type: "accuse"; suspect: Suspect };
};

export type TurnResponse = {
  /** What the player said. Empty when Saaras heard nothing. */
  heard: string;
  lines: Line[];
  /** Clues found in this turn. */
  clues: Clue[];
  /** The player seems to accuse someone. The UI asks before it ends the story. */
  accuses: Suspect | null;
  ending: Ending | null;
};
