const seen = new Map<string, number[]>();

/**
 * True when one visitor asks for something costly too often. It counts on this
 * server only, so it slows a script down but does not replace a spending cap.
 */
export function isTooMany(
  request: Request,
  what: string,
  max: number,
  minutes: number,
): boolean {
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "";
  const key = `${what} ${visitor.trim()}`;
  const now = Date.now();
  const recent = (seen.get(key) ?? []).filter(
    (time) => now - time < minutes * 60_000,
  );
  const tooMany = recent.length >= max;
  if (!tooMany) recent.push(now);
  if (seen.size > 5_000) seen.clear(); // Keeps the memory small.
  seen.set(key, recent);
  return tooMany;
}
