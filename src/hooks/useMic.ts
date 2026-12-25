"use client";

import { useCallback, useState } from "react";

/**
 * Hold-to-talk input.
 *
 * AJAY: this is a stub. Replace the inside of this hook with real recording
 * and speech-to-text (POST /api/stt). Keep the returned shape and the UI will
 * not need to change:
 *
 * - `available`: false while there is no speech-to-text. The player then
 *   falls back to the text box.
 * - `start()`: begin recording (the button was pressed).
 * - `stop()`: end recording and resolve with what the player said, or null
 *   if nothing was understood.
 */
export type Mic = {
  available: boolean;
  listening: boolean;
  start: () => void;
  stop: () => Promise<string | null>;
};

export function useMic(): Mic {
  const [listening, setListening] = useState(false);

  const start = useCallback(() => setListening(true), []);
  const stop = useCallback(async () => {
    setListening(false);
    return null;
  }, []);

  return { available: false, listening, start, stop };
}
