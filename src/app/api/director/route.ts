import { sarvamAsk } from "@/lib/chat";
import {
  MAX_PLAYER_CHARS,
  parseState,
  RateLimitError,
  runTurn,
} from "@/lib/director";
import { getStory } from "@/lib/stories";

export const maxDuration = 60;

const badRequest = (error: string) => Response.json({ error }, { status: 400 });

/** One player message in, the characters' reply and new story state out. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null)
    return badRequest("Body must be JSON");

  const { storyId, playerText } = body;
  const story = typeof storyId === "string" ? getStory(storyId) : undefined;
  if (!story) return badRequest("Unknown storyId");
  if (typeof playerText !== "string" || !playerText.trim())
    return badRequest("playerText is required");
  if (playerText.length > MAX_PLAYER_CHARS)
    return badRequest(`playerText must be at most ${MAX_PLAYER_CHARS} characters`);
  const state = parseState(story, body.state);
  if (typeof state === "string") return badRequest(state);

  try {
    return Response.json(
      await runTurn(story, state, playerText.trim(), sarvamAsk(request.signal)),
    );
  } catch (error) {
    console.error("Director turn failed:", error);
    const status = error instanceof RateLimitError ? 429 : 502;
    return Response.json({ error: "Story service failed" }, { status });
  }
}
