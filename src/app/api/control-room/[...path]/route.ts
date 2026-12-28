import { isTooMany } from "@/lib/limit";

/**
 * Gives the browser a short-lived link to our Sarvam voice agent, so that the
 * API key stays on the server. The path comes from Sarvam's SDK. We ignore the
 * ids in it: the player can reach our control room agent and no other.
 */
export async function GET(request: Request) {
  const {
    SARVAM_VOICE_AGENTS_KEY: key,
    SARVAM_ORG_ID: org,
    SARVAM_WORKSPACE_ID: workspace,
    SARVAM_CONTROL_ROOM_AGENT_ID: agent,
  } = process.env;
  if (!key || !org || !workspace || !agent)
    return Response.json(
      { error: "The control room is not set up" },
      { status: 503 },
    );

  // Every call costs credits.
  if (isTooMany(request, "call", 6, 10))
    return Response.json({ error: "Too many calls" }, { status: 429 });

  try {
    const response = await fetch(
      `https://apps.sarvam.ai/api/app-runtime/orgs/${org}/workspaces/${workspace}/apps/${agent}/url?interaction_type=call`,
      {
        headers: { "X-API-Key": key },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]),
      },
    );
    if (!response.ok)
      throw new Error(`${response.status}: ${await response.text()}`);
    return Response.json(await response.json(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (!request.signal.aborted) console.error("Control room failed:", error);
    return Response.json(
      { error: "The control room did not answer" },
      { status: 502 },
    );
  }
}
