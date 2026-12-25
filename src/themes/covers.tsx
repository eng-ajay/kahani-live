import type { ComponentType } from "react";
import { BlackoutCover } from "./blackout/Cover";

/** The picture each story shows on the home shelf. Stories without one are not listed. */
export const COVERS: Record<string, ComponentType> = {
  blackout: BlackoutCover,
};
