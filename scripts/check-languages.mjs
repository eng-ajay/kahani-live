/**
 * Asks the three clue questions out loud in all 11 languages. Every question
 * comes in the middle of a game in another language, so each one is a change of
 * language. Bulbul speaks the question, and Saaras, Prism and 105B do the rest.
 *
 * npm run check:languages                                  (needs `npm run dev`)
 * npm run check:languages -- https://kahani-live.vercel.app
 */
import { CLUES, IDEAS, LANGUAGE_NAMES, voiceFor } from "../src/lib/story.ts";

const SITE = process.argv[2] ?? "http://localhost:3000";
const AT_ONCE = 3;
const SCRIPTS = {
  "hi-IN": "Devanagari",
  "mr-IN": "Devanagari",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "bn-IN": "Bengali",
  "gu-IN": "Gujarati",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "pa-IN": "Gurmukhi",
  "od-IN": "Oriya",
  "en-IN": "Latin",
};
const has = (script, text) =>
  new RegExp(`\\p{Script=${script}}`, "u").test(text);

/** English words are fine in every language, but no third script is. */
const isIn = (language, text) =>
  has(SCRIPTS[language], text) &&
  !Object.values(SCRIPTS).some(
    (script) =>
      script !== "Latin" && script !== SCRIPTS[language] && has(script, text),
  );

async function ask(language, before, clue) {
  const speech = await fetch(`${SITE}/api/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: IDEAS[language][clue],
      speaker: voiceFor("rao", language),
      language,
    }),
  });
  if (!speech.ok) throw new Error(`speech ${speech.status}`);

  const form = new FormData();
  form.set("audio", await speech.blob(), "question.mp3");
  form.set(
    "turn",
    JSON.stringify({
      language: before,
      history: [{ who: "you", text: IDEAS[before][clue] }],
      clues: [],
      asked: 1,
      action: { type: "say" },
    }),
  );
  const started = performance.now();
  const reply = await fetch(`${SITE}/api/turn`, { method: "POST", body: form });
  const ms = Math.round(performance.now() - started);
  if (!reply.ok) throw new Error(`turn ${reply.status}`);
  const { heard, language: now, lines, clues } = await reply.json();
  return {
    ms,
    heard,
    said: lines.map((line) => line.text).join(" / "),
    switched: now === language,
    answered:
      lines.length > 0 && lines.every((line) => isIn(language, line.text)),
    clue: clues.includes(clue),
  };
}

const languages = Object.keys(LANGUAGE_NAMES);
const jobs = languages.flatMap((language, index) =>
  CLUES.map((clue, step) => ({
    language,
    before: languages[(index + step + 1) % languages.length],
    clue,
  })),
);
const results = [];
const queue = [...jobs];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let job; (job = queue.shift());) {
      const result = await ask(job.language, job.before, job.clue).catch(
        (error) => ({ error: String(error) }),
      );
      results.push(result);
      const { error, switched, answered, clue, ms, heard, said } = result;
      const marks = [switched, answered, clue].map((ok) => (ok ? "ok" : "NO"));
      console.log(
        `${job.before} to ${job.language}  ${job.clue}  ` +
          (error ?? `${marks.join(" ")}  ${ms} ms  ${heard}  >  ${said}`),
      );
    }
  }),
);

const count = (key) => results.filter((result) => result[key]).length;
const times = results.flatMap(({ ms }) => ms ?? []).sort((a, b) => a - b);
const at = (part) => times[Math.floor((times.length - 1) * part)];
console.log(`
${jobs.length} spoken questions, each in a new language
Language heard right:           ${count("switched")}
Answer in the same language:    ${count("answered")}
Answer gave the clue asked for: ${count("clue")}
No answer:                      ${count("error")}
Time to the answer: middle ${at(0.5)} ms, 9 of 10 under ${at(0.9)} ms, slowest ${at(1)} ms`);
if (count("answered") < jobs.length) process.exitCode = 1;
