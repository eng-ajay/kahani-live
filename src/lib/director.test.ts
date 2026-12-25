import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cleanLines, parseState, runTurn } from "./director.ts";
import type { Ask, Story } from "./director.ts";
import type { StoryState } from "./types.ts";

const story: Story = JSON.parse(
  readFileSync(new URL("../../stories/blackout.json", import.meta.url), "utf8"),
);
const start: StoryState = {
  beat: "arrival",
  scene: "study",
  turn: 0,
  clues: [],
  accused: null,
  history: [],
};
const PROOF = ["wet_saree", "limp_steps", "spare_key", "glass_seen"];
const chat = {
  lines: [
    { character: "prabir", emotion: "angry", text: "मुझे क्या पता?", subtitle: "How would I know?" },
  ],
};
/** Replies in order and records every request. */
function fake(...replies: unknown[]) {
  const seen: Parameters<Ask>[0][] = [];
  const ask: Ask = async (request) => {
    seen.push(request);
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    return reply;
  };
  return { ask, seen };
}
const turn = (state: Partial<StoryState>, ...replies: unknown[]) =>
  runTurn(story, { ...start, ...state }, "...", fake(...replies).ask);

test("a clue plays its written line and is recorded", async () => {
  const r = await turn({}, { action: "milk_ring" });
  assert.equal(r.newClue?.id, "milk_ring");
  assert.deepEqual(r.state.clues, ["milk_ring"]);
  assert.equal(r.state.beat, "questioning");
  assert.equal(r.state.scene, "study");
  assert.equal(r.state.turn, 1);
});

test("a locked clue cannot be found, even if the model picks it", async () => {
  const r = await turn({}, { action: "glass_seen" }, chat);
  assert.equal(r.newClue, null);
  assert.deepEqual(r.state.clues, []);
});

test("an accusation asks for confirmation, and can be withdrawn", async () => {
  const asked = await turn({ beat: "questioning" }, { action: "accuse_prabir" });
  assert.equal(asked.state.beat, "accusation");
  assert.equal(asked.state.accused, "prabir");
  assert.equal(asked.ending, null);

  const back = await turn(asked.state, { name: "none", answer: "no" });
  assert.equal(back.state.beat, "questioning");
  assert.equal(back.state.accused, null);
});

test("the right name with proof leads to the choice and both its endings", async () => {
  const r = await turn(
    { beat: "accusation", accused: "haripada", clues: PROOF },
    { name: "none", answer: "yes" },
  );
  assert.equal(r.state.beat, "choice");
  assert.equal(r.ending, null);
  for (const [choice, id] of [["hand_over", "the_law"], ["stay_silent", "the_silence"]]) {
    const end = await turn(r.state, { choice });
    assert.equal(end.ending?.id, id);
    assert.equal(end.state.beat, "ended");
  }
  const unsure = await turn(r.state, { choice: "unclear" });
  assert.equal(unsure.state.beat, "choice");
});

test("the right name without proof, and the wrong names", async () => {
  for (const [accused, id] of [["haripada", "half_truth"], ["prabir", "wrong_name"], ["hemlata", "wrong_name"]]) {
    const r = await turn({ beat: "accusation", accused }, { name: accused, answer: "yes" });
    assert.equal(r.ending?.id, id);
    if (id === "wrong_name") assert.equal(r.lines[0].character, accused);
  }
});

test("changing the name asks for confirmation again", async () => {
  const r = await turn(
    { beat: "accusation", accused: "prabir" },
    { name: "hemlata", answer: "no" },
  );
  assert.equal(r.state.accused, "hemlata");
  assert.equal(r.ending, null);
});

test("dawn forces an accusation that cannot be postponed", async () => {
  const last = story.public.clock.maxTurns - 1;
  const r = await turn({ beat: "questioning", turn: last }, { action: "none" }, chat);
  assert.equal(r.state.beat, "accusation");
  const no = await turn(r.state, { name: "none", answer: "no" });
  assert.equal(no.state.beat, "accusation");
});

test("the improviser is never told the solution", async () => {
  const f = fake({ action: "none" }, chat);
  await runTurn(story, start, "...", f.ask);
  const prompt = f.seen[1].system;
  for (const secret of ["sleeping powder", "godown", "grandson", "He is the killer", "spare"])
    assert.ok(!prompt.includes(secret), secret);
});

test("a stuck player gets a hint", async () => {
  const history = [1, 2].flatMap(() => [
    { speaker: "player", text: "हाँ" },
    { speaker: "prabir", text: "क्या?" },
  ]);
  const r = await turn({ beat: "questioning", turn: 2, history }, { action: "none" }, chat);
  assert.equal(r.lines.at(-1)?.character, "nirmal");
  assert.equal(r.lines.length, 2);
});

test("a hint covers for a failed improvised reply", async () => {
  const r = await turn({}, { action: "none" }, new Error("x"), new Error("x"));
  assert.equal(r.lines.length, 1);
  assert.equal(r.lines[0].character, "nirmal");
});

test("a cut-off reply is retried at a warmer temperature", async () => {
  const f = fake(new SyntaxError("cut off"), { action: "milk_ring" });
  const r = await runTurn(story, start, "...", f.ask);
  assert.equal(r.newClue?.id, "milk_ring");
  assert.ok(f.seen[1].temperature > f.seen[0].temperature);
});

test("cleanLines drops made-up tags and unspeakable lines", () => {
  const l = (text: string, emotion = "none", character = "prabir") => ({ character, emotion, text, subtitle: "x" });
  assert.equal(cleanLines(story, { lines: [l("<b>[SIGH] हाँ [NOD]</b>")] })[0].text, "[SIGH] हाँ");
  assert.equal(cleanLines(story, { lines: [l("हाँ", "lust")] })[0].emotion, undefined);
  assert.deepEqual(cleanLines(story, { lines: [l("mujhe nahi pata"), l("हाँ", "none", "ghost")] }), []);
  assert.deepEqual(cleanLines(story, null), []);
});

test("parseState rejects bad state", () => {
  assert.equal(typeof parseState(story, start), "object");
  for (const bad of [null, { ...start, beat: "ended" }, { ...start, clues: ["x"] }, { ...start, history: [null] }, { ...start, accused: "nirmal" }])
    assert.equal(typeof parseState(story, bad), "string");
});
