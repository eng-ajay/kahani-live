import { getDirector, getPublicStory, type Director } from "@/lib/stories.server";
import type { PublicStory } from "@/lib/story";
import type {
  Clue,
  Ending,
  Line,
  StoryState,
  TurnRequest,
  TurnResponse,
} from "@/lib/types";

/**
 * A stand-in for POST /api/director, with the same request and response.
 * It has no language model: it matches keywords in what the player said and
 * walks the story file. Good enough to play the demo path and all endings.
 */

/** Lower-case, and drop the nukta so that "क़ातिल" and "कातिल" both match. */
function normalise(text: string): string {
  return text.normalize("NFD").replace(/\u093c/g, "").toLowerCase();
}

const SUSPECTS: Record<string, RegExp> = {
  haripada: /हरिपद|haripad/,
  hemlata: /हेमलता|hemlata/,
  prabir: /प्रबीर|prabir/,
};

const ACCUSES = /कातिल|हत्यार|खूनी|खून किया|मारा है|killer|murderer|accuse|did it/;
const STAYS_SILENT = /चुप|खामोश|छोड|जाने द|silent|silence|quiet|let him go/;
const TELLS_POLICE = /सच|पुलिस|कानून|बता|सौंप|police|truth|law|hand him/;

/** Words that ask about each clue. Written without nuktas, see normalise(). */
const ASKS_ABOUT: Record<string, RegExp> = {
  milk_ring: /मेज|कमरा|कमरे|लाश|कुर्सी|desk|study|room|body|table/,
  rice_ledger: /बही|हिसाब|खाता|व्यापार|दुश्मन|ledger|accounts|business|enem/,
  wet_saree: /साडी|गीली|भीग|सो रही|नौ बजे|saree|sari|wet|asleep/,
  limp_steps: /सुना|सुनी|आवाज|आहट|देखा|heard|hear|saw|sound/,
  spare_key: /जेब|चाबी|सिनेमा|cinema|पैसे|pocket|key|money/,
  glass_seen: /गिलास|पहले कौन|glass|went in first/,
  village_letter: /गाँव|गांव|परिवार|बेटी|नाती|चिट्ठी|गमछ|गाँठ|गांठ|village|family|daughter|letter|knot/,
};

/** What a suspect says when the player has not earned an answer yet. */
const DEFLECTS: Record<string, Line> = {
  hemlata: {
    character: "hemlata",
    text: "मैंने कह दिया, मैं सो रही थी। इससे ज़्यादा मुझे कुछ नहीं कहना।",
    subtitle: "I have told you, I was asleep. I have nothing more to say.",
  },
  prabir: {
    character: "prabir",
    emotion: "angry",
    text: "फिर वही सवाल! मैं cinema में था, बस। और कितनी बार बताऊँ?",
    subtitle: "The same question again! I was at the cinema, that's all. How many times must I say it?",
  },
  haripada: {
    character: "haripada",
    emotion: "fear",
    text: "मैं तो नीचे रसोई में था, हुज़ूर। मुझे कुछ नहीं मालूम।",
    subtitle: "I was down in the kitchen, huzoor. I know nothing.",
  },
};

const NIRMAL = {
  askName: {
    character: "nirmal",
    emotion: "whisper",
    text: "तो किसका नाम लेंगे आप? हेमलता देवी, प्रबीर... या हरिपद?",
    subtitle: "Then whose name will you give? Hemlata Devi, Prabir... or Haripada?",
  },
  dawn: {
    character: "nirmal",
    text: "बाहर उजाला होने लगा है। अब वक़्त नहीं बचा। एक नाम लीजिए।",
    subtitle: "It is getting light outside. There is no time left. Give me a name.",
  },
  askChoice: {
    character: "nirmal",
    emotion: "whisper",
    text: "गाड़ी फाटक पर आ गई है। बताइए, सच बता दें... या चुप रहें?",
    subtitle: "The car is at the gate. Tell me, do we tell the truth... or stay silent?",
  },
  nothingLeft: {
    character: "nirmal",
    text: "जो सुनना था, आप सुन चुके। अब बस एक नाम बाक़ी है।",
    subtitle: "You have heard what there was to hear. Only a name is left now.",
  },
} satisfies Record<string, Line>;

function takeTurn(
  story: PublicStory,
  director: Director,
  state: StoryState,
  playerText: string,
): TurnResponse {
  const said = normalise(playerText);
  const found = new Set(state.clues);
  const base: StoryState = {
    ...state,
    turn: state.turn + 1,
    history: [...state.history, { speaker: "player", text: playerText }],
  };

  const reply = (
    lines: Line[],
    patch: Partial<StoryState> = {},
    newClue: Clue | null = null,
    ending: Ending | null = null,
  ): TurnResponse => ({
    lines,
    state: {
      ...base,
      ...patch,
      history: [
        ...base.history,
        ...lines.map((line) => ({ speaker: line.character, text: line.text })),
      ],
    },
    newClue,
    ending,
  });

  const end = (id: string, lines: Line[], accused: string): TurnResponse => {
    const ending = director.endings.find((e) => e.id === id)!;
    return reply(
      lines,
      { beat: "ended", scene: "veranda", accused },
      null,
      { id: ending.id, title: ending.title, titleHindi: ending.titleHindi },
    );
  };
  const endingLines = (id: string) =>
    director.endings.find((e) => e.id === id)!.lines;

  if (state.beat === "ended") return reply([]);

  // The last decision: hand him over, or say nothing.
  if (state.beat === "choice") {
    const accused = state.accused ?? director.culprit;
    if (STAYS_SILENT.test(said))
      return end("the_silence", endingLines("the_silence"), accused);
    if (TELLS_POLICE.test(said))
      return end("the_law", endingLines("the_law"), accused);
    return reply([NIRMAL.askChoice]);
  }

  const named = Object.keys(SUSPECTS).find((id) => SUSPECTS[id].test(said));

  // Naming the killer.
  if (state.beat === "accusation" || ACCUSES.test(said)) {
    if (!named)
      return reply([NIRMAL.askName], { beat: "accusation", scene: "drawing_room" });

    if (named !== director.proof.suspect) {
      const wrong = director.endings.find((e) => e.id === "wrong_name")!;
      const protest = wrong.variants?.[named];
      return end("wrong_name", [...(protest ? [protest] : []), ...wrong.lines], named);
    }
    const proven = director.proof.allOf.every((id) => found.has(id));
    if (!proven) return end("half_truth", endingLines("half_truth"), named);
    return reply(director.confessionLines, {
      beat: "choice",
      scene: "kitchen_yard",
      accused: named,
    });
  }

  // Questioning. At most one clue per turn.
  const open = (clue: Director["clues"][number]) =>
    !found.has(clue.id) && clue.requires.every((id) => found.has(id));
  const asked = director.clues.filter(
    (clue) => !found.has(clue.id) && ASKS_ABOUT[clue.id]?.test(said),
  );
  const clue = asked.find(open);

  let lines: Line[];
  let patch: Partial<StoryState> = {};
  let newClue: Clue | null = null;

  if (clue) {
    lines = [clue.line];
    newClue = { id: clue.id, name: clue.name, fact: clue.fact };
    patch = {
      beat: "questioning",
      clues: [...state.clues, clue.id],
      scene: clue.source === "study" ? "study" : "drawing_room",
    };
  } else {
    const dodger = named ?? asked.find((c) => DEFLECTS[c.source])?.source;
    if (dodger) {
      lines = [DEFLECTS[dodger]];
      patch = { beat: "questioning", scene: "drawing_room" };
    } else {
      const nudge = director.characters.nirmal?.nudges?.find((n) => {
        const target = director.clues.find((c) => c.id === n.missing);
        return target && open(target);
      });
      lines = [
        nudge
          ? { character: "nirmal", text: nudge.text, subtitle: nudge.subtitle }
          : NIRMAL.nothingLeft,
      ];
      if (state.beat === "arrival" && base.turn >= 2) patch = { beat: "questioning" };
    }
  }

  // Dawn: the player has to name someone now.
  if (base.turn >= story.clock.maxTurns) {
    lines = [...lines, NIRMAL.dawn];
    patch = { ...patch, beat: "accusation", scene: "drawing_room" };
  }

  return reply(lines, patch, newClue);
}

function isState(value: unknown): value is StoryState {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    typeof s.beat === "string" &&
    typeof s.scene === "string" &&
    typeof s.turn === "number" &&
    Array.isArray(s.clues) &&
    Array.isArray(s.history)
  );
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Partial<TurnRequest> | null;
  if (!body || typeof body.storyId !== "string" || typeof body.playerText !== "string" || !isState(body.state))
    return Response.json({ error: "Body must be a TurnRequest" }, { status: 400 });

  const story = getPublicStory(body.storyId);
  const director = getDirector(body.storyId);
  if (!story || !director)
    return Response.json({ error: "Unknown story" }, { status: 404 });

  // A real director takes a moment to think. Keep the wait so the UI shows it.
  await new Promise((resolve) => setTimeout(resolve, 900));

  return Response.json(takeTurn(story, director, body.state, body.playerText.slice(0, 500)));
}
