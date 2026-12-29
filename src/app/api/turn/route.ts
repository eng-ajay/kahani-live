import {
  answer,
  confirmsArrest,
  endingFor,
  isLastStop,
  playEnding,
  playOpening,
} from "@/lib/director";
import {
  LANGUAGES,
  SarvamError,
  readPaper,
  transcribe,
  transcribeAny,
} from "@/lib/sarvam";
import {
  CHARACTERS,
  CLUES,
  MAX_PAPER_BYTES,
  SUSPECTS,
  type HistoryLine,
  type Suspect,
  type TurnRequest,
  type TurnResponse,
} from "@/lib/story";

export const maxDuration = 60;

const MAX_AUDIO_BYTES = 4_000_000;
const MAX_SAY_CHARS = 300;
const MAX_HISTORY = 16;

const isOneOf = <T>(list: readonly T[], value: unknown): value is T =>
  list.includes(value as T);

function parseTurn(raw: FormDataEntryValue | null): TurnRequest | string {
  let body: Partial<TurnRequest> | null = null;
  try {
    body = JSON.parse(String(raw));
  } catch {}
  if (typeof body !== "object" || body === null) return "turn must be JSON";

  const { language, history, clues, asked, action } = body;
  if (!isOneOf(LANGUAGES, language))
    return `language must be one of: ${LANGUAGES.join(", ")}`;
  if (!Array.isArray(clues) || !clues.every((clue) => isOneOf(CLUES, clue)))
    return "clues must be a list of clue ids";
  if (!Number.isInteger(asked) || asked! < 0)
    return "asked must be a whole number";
  const isHistoryLine = (line: HistoryLine) =>
    isOneOf([...CHARACTERS, "you"], line?.who) &&
    typeof line.text === "string" &&
    line.text.length <= 500;
  if (!Array.isArray(history) || !history.every(isHistoryLine))
    return "history must be a list of {who, text}";

  if (action?.type === "say") {
    const { text, confirming, paperOf } = action;
    if (text !== undefined && typeof text !== "string")
      return "text must be a string";
    if (text && text.length > MAX_SAY_CHARS)
      return `text must be at most ${MAX_SAY_CHARS} characters`;
    if (confirming !== undefined && !isOneOf(SUSPECTS, confirming))
      return `confirming must be one of: ${SUSPECTS.join(", ")}`;
    if (paperOf !== undefined && !isOneOf(CLUES, paperOf))
      return `paperOf must be one of: ${CLUES.join(", ")}`;
  } else if (action?.type === "accuse") {
    if (!isOneOf(SUSPECTS, action.suspect))
      return `suspect must be one of: ${SUSPECTS.join(", ")}`;
  } else if (action?.type !== "start") {
    return "action must be start, say or accuse";
  }

  return {
    language,
    history: history.slice(-MAX_HISTORY),
    clues: [...new Set(clues)],
    asked: asked!,
    action,
  };
}

async function play(
  { language: current, history, clues, asked, action }: TurnRequest,
  audio: Blob | null,
  paper: File | null,
  signal: AbortSignal,
): Promise<TurnResponse> {
  let language = current;
  const turn: TurnResponse = {
    heard: "",
    language,
    lines: [],
    clues: [],
    accuses: null,
    ending: null,
  };

  if (action.type === "start")
    return { ...turn, lines: await playOpening(language, signal) };

  const arrest = async (suspect: Suspect) => {
    const ending = endingFor(suspect, clues);
    const said: HistoryLine = { who: "you", text: `${suspect} is the thief.` };
    const lines = await playEnding(
      ending,
      language,
      [...history, said],
      clues,
      signal,
    );
    return { ...turn, lines, ending };
  };
  if (action.type === "accuse") return arrest(action.suspect);

  let heard = (action.text ?? "").trim();
  if (audio && action.confirming)
    heard = await transcribe(audio, language, signal);
  else if (audio) {
    ({ text: heard, language } = await transcribeAny(audio, current, signal));
    turn.language = language;
  }
  if (paper) {
    const words = await readPaper(paper, language, signal);
    heard = words && `Look at this paper. It says: ${words.slice(0, 350)}`;
  }
  if (!heard) return turn;

  const { confirming } = action;
  if (confirming && (await confirmsArrest(heard, confirming, signal)))
    return { ...(await arrest(confirming)), heard };

  const missing = CLUES.filter((clue) => !clues.includes(clue));
  const reply = await answer(
    heard,
    language,
    history,
    missing,
    paper && { clue: action.paperOf },
    signal,
  );
  // A paper is free: the train does not move. On the last stop the player still
  // gets to confirm an accusation.
  if (paper || reply.accuses || !isLastStop(asked + 1))
    return { ...turn, heard, ...reply };

  const soFar: HistoryLine[] = [
    ...history,
    { who: "you", text: heard },
    ...reply.lines.map(({ character, text }) => ({ who: character, text })),
  ];
  const last = await playEnding(
    "last_stop",
    language,
    soFar,
    [...clues, ...reply.clues],
    signal,
  );
  return {
    heard,
    language,
    lines: [...reply.lines, ...last],
    clues: reply.clues,
    accuses: null,
    ending: "last_stop",
  };
}

/** One turn of the story: the player's voice or text in, the characters' lines out. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form)
    return Response.json({ error: "Body must be form data" }, { status: 400 });

  const turn = parseTurn(form.get("turn"));
  if (typeof turn === "string")
    return Response.json({ error: turn }, { status: 400 });

  const audio = form.get("audio");
  if (audio !== null && !(audio instanceof Blob))
    return Response.json({ error: "audio must be a file" }, { status: 400 });
  if (audio && audio.size > MAX_AUDIO_BYTES)
    return Response.json({ error: "Recording is too long" }, { status: 413 });
  const paper = form.get("paper");
  if (paper !== null && !(paper instanceof File))
    return Response.json({ error: "paper must be a file" }, { status: 400 });
  if (paper && paper.size > MAX_PAPER_BYTES)
    return Response.json({ error: "Paper is too large" }, { status: 413 });

  try {
    const started = performance.now();
    const reply = await play(turn, audio, paper, request.signal);
    console.info(
      "turn",
      JSON.stringify({
        ms: Math.round(performance.now() - started),
        language: reply.language,
        action: turn.action.type,
        lines: reply.lines.map((line) => `${line.character}:${line.emotion}`),
        // What people say stays out of the log unless we ask for it.
        ...(process.env.LOG_WORDS && {
          heard: reply.heard,
          said: reply.lines.map((line) => line.text),
        }),
      }),
    );
    return Response.json(reply);
  } catch (error) {
    console.error("Story turn failed:", error);
    const busy = error instanceof SarvamError && error.status === 429;
    return Response.json(
      { error: "The story service failed" },
      { status: busy ? 429 : 502 },
    );
  }
}
