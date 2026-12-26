/** The parts of the story the browser may see. Secrets live in director.ts. */
import type { Emotion, Language } from "@/lib/sarvam";

export const CHARACTERS = ["rao", "meera", "chotu"] as const;
export type Character = (typeof CHARACTERS)[number];

/** Who the player can arrest. Rao is the inspector on the case. */
export const SUSPECTS = ["meera", "chotu"] as const satisfies Character[];
export type Suspect = (typeof SUSPECTS)[number];

export const CAST: Record<
  Character,
  { name: string; role: string; voice: string; englishVoice: string }
> = {
  rao: {
    name: "Inspector Rao",
    role: "Railway inspector",
    voice: "mukul_hi_suspense",
    englishVoice: "rustom_en_suspense",
  },
  meera: {
    name: "Meera",
    role: "Nervous passenger",
    voice: "simran_hi_conversation",
    englishVoice: "simran_en_therapist",
  },
  chotu: {
    name: "Chotu",
    role: "Chai seller",
    voice: "ashok_hi_character",
    englishVoice: "dev_en_conversational",
  },
};

export function voiceFor(character: Character, language: Language): string {
  const { voice, englishVoice } = CAST[character];
  return language === "en-IN" ? englishVoice : voice;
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
    detail:
      "Meera says she boarded at Andheri. Chotu sold her chai at Dadar.",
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
  emotion: Emotion;
  text: string;
  /** English subtitle. */
  english: string;
};
export type HistoryLine = { who: Character | "you"; text: string };

export type TurnRequest = {
  language: Language;
  history: HistoryLine[];
  clues: Clue[];
  /** Questions asked before this turn. */
  asked: number;
  action:
    | { type: "start" }
    /** Leave `text` out when the turn carries recorded audio. */
    | { type: "say"; text?: string }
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
