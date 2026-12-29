"use client";

import { useEffect, useState } from "react";
import type { Language } from "@/lib/sarvam";
import type { Line } from "@/lib/story";

const done = new Map<string, Promise<string>>();
const TRIES = 3;

// A new subtitle language asks for the whole script. Sarvam refuses many
// requests at once, so only a few lines go out together.
let free = 4;
const queue: (() => void)[] = [];

async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  if (free > 0) free--;
  else await new Promise<void>((resolve) => queue.push(resolve));
  try {
    return await work();
  } finally {
    const next = queue.shift();
    if (next) next();
    else free++;
  }
}

async function request(text: string, from: Language, to: Language) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, from, to }),
    });
    if (response.ok) return (await response.json()).text as string;
    if (attempt === TRIES)
      throw new Error(`Translate failed: ${response.status}`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 500));
  }
}

/** Asks once for each line and language, even when the player switches back. */
function translated(text: string, from: Language, to: Language) {
  const key = `${from} ${to} ${text}`;
  let result = done.get(key);
  if (!result) {
    result = inTurn(() => request(text, from, to));
    result.catch(() => done.delete(key)); // So that the next try can work.
    done.set(key, result);
  }
  return result;
}

/** One line in the player's subtitle language. The director writes the English. */
export function Subtitle({
  line,
  spoken,
  language,
}: {
  line: Line;
  spoken: Language;
  language: Language;
}) {
  const [result, setResult] = useState({ language, text: "" });
  const english = language === "en-IN" ? line.english : "";

  useEffect(() => {
    if (english) return;
    let current = true;
    // From the spoken line: the English can lose who did what.
    translated(line.text.replace(/\[[A-Z]+\]/g, ""), spoken, language)
      .catch(() => line.english) // English is better than no subtitle.
      .then((text) => current && setResult({ language, text }));
    return () => {
      current = false;
    };
  }, [line, spoken, language, english]);

  const text = english || (result.language === language ? result.text : "");
  return <p className="mt-0.5 min-h-6 leading-snug text-soft">{text}</p>;
}
