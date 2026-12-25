import type { ComponentType } from "react";
import BlackoutTheme from "./blackout/BlackoutTheme";
import type { ThemeProps } from "./types";

/** One theme per story id. A story without a theme cannot be played. */
export const THEMES: Record<string, ComponentType<ThemeProps>> = {
  blackout: BlackoutTheme,
};
