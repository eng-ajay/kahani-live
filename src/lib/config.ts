/**
 * Where the player sends each turn.
 * "/api/director" is the real story director (Sarvam LLM).
 * "/api/mock-turn" is a keyword-matching stand-in with the same contract:
 * switch to it if the director is slow or rate-limited.
 */
export const TURN_ENDPOINT = "/api/director";

export const TTS_ENDPOINT = "/api/tts";

/** Sound files are looked up here by cue name, e.g. /sfx/door_creak.mp3. */
export const SFX_BASE = "/sfx";
