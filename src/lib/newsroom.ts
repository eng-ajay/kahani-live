import type { Newspaper } from "@/lib/story";

/** The finished game, as the reporter gets it. */
export type CaseNotes = {
  language: string;
  outcome: string;
  stops: number;
  clues: string[];
  lines: { who: string; text: string }[];
};

const COWORK_URL = "https://chat.sarvamclaw.sarvam.ai";

async function cowork(path: string, body: object, signal: AbortSignal) {
  const response = await fetch(COWORK_URL + path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SARVAM_API_KEY}`,
      "X-Panja-Origin": "managed_agents",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok)
    throw new Error(
      `Cowork returned ${response.status}: ${(await response.text()).slice(0, 300)}`,
    );
  return response;
}

/**
 * Asks our Sarvam Cowork reporter for tomorrow's front page. Takes 10 to 25
 * seconds. `npm run setup:newsroom` creates the reporter.
 */
export async function writeNewspaper(
  notes: CaseNotes,
  signal: AbortSignal,
): Promise<Newspaper> {
  const agentId = process.env.SARVAM_NEWSROOM_AGENT_ID;
  if (!agentId) throw new Error("SARVAM_NEWSROOM_AGENT_ID is not set");

  const session = await cowork("/v1/conversations", { agentId }, signal);
  const { id } = (await session.json()) as { id: string };
  const reply = await cowork(
    "/v1/responses",
    {
      id,
      agentId,
      message: {
        id: crypto.randomUUID(),
        role: "user",
        parts: [{ type: "text", text: JSON.stringify(notes) }],
      },
    },
    signal,
  );

  // The reply is a stream of events. One of them carries the front page, which
  // Sarvam has already checked against the schema in setup-newsroom.mjs.
  for (const line of (await reply.text()).split("\n")) {
    if (!line.startsWith("data: {")) continue;
    const event = JSON.parse(line.slice(6));
    if (event.type === "data-output") return event.data.output;
  }
  throw new Error("The reporter wrote nothing");
}
