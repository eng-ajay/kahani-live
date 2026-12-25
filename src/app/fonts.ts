import { IBM_Plex_Mono, Rozha_One, Tiro_Devanagari_Hindi } from "next/font/google";

/** Kahani Live's own faces, for the home page and anything outside a story. */
export const brandDisplay = Rozha_One({
  weight: "400",
  subsets: ["devanagari", "latin"],
  variable: "--kl-display",
  display: "swap",
});

export const brandText = Tiro_Devanagari_Hindi({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["devanagari", "latin"],
  variable: "--kl-text",
  display: "swap",
});

export const brandLabel = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--kl-label",
  display: "swap",
});
