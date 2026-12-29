/** The rules that our code decides, not the model. Needs no API key. */
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// "@/lib/story" is how the app writes src/lib/story.ts.
registerHooks({
  resolve: (name, context, next) =>
    next(
      name.startsWith("@/")
        ? new URL(`../src/${name.slice(2)}.ts`, import.meta.url).href
        : name,
      context,
    ),
});
const { endingFor, isLastStop } = await import("@/lib/director");
const { LANGUAGES } = await import("@/lib/sarvam");
const story = await import("@/lib/story");

/** Every group of clues a player can hold: 8 in all. */
const HANDS = story.CLUES.reduce(
  (hands, clue) => [...hands, ...hands.map((hand) => [...hand, clue])],
  [[]],
);

test("Meera is arrested with two clues or more, and walks free with fewer", () => {
  assert.equal(HANDS.length, 8);
  for (const hand of HANDS)
    assert.equal(
      endingFor("meera", hand),
      hand.length >= 2 ? "solved" : "no_proof",
    );
});

test("Chotu is always the wrong person", () => {
  for (const hand of HANDS)
    assert.equal(endingFor("chotu", hand), "wrong_person");
});

test("the train reaches Virar after 12 questions, not before", () => {
  assert.equal(story.STATIONS.at(-1), "Virar");
  assert.equal(isLastStop(11), false);
  assert.equal(isLastStop(12), true);
});

test("all 11 languages have a name, three voices and a question for each clue", () => {
  assert.equal(LANGUAGES.length, 11);
  for (const language of LANGUAGES) {
    assert.ok(story.LANGUAGE_NAMES[language]);
    const voices = story.CHARACTERS.map((id) => story.voiceFor(id, language));
    assert.equal(new Set(voices).size, 3, `${language} shares a voice`);
    for (const clue of story.CLUES) assert.ok(story.IDEAS[language][clue]);
  }
});
