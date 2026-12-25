import { IBM_Plex_Mono, Kalam, Rozha_One, Tiro_Devanagari_Hindi } from "next/font/google";

/** Reading face. A classical Devanagari with a matching Latin italic for subtitles. */
export const textFace = Tiro_Devanagari_Hindi({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["devanagari", "latin"],
  variable: "--bk-text",
  display: "swap",
});

/** Names and titles. Heavy, high-contrast, like a 1940s playbill. */
export const displayFace = Rozha_One({
  weight: "400",
  subsets: ["devanagari", "latin"],
  variable: "--bk-display",
  display: "swap",
});

/** The hand that writes in the ledger. */
export const handFace = Kalam({
  weight: ["400", "700"],
  subsets: ["devanagari", "latin"],
  variable: "--bk-hand",
  display: "swap",
});

/** Clock, labels and the voice slate. */
export const labelFace = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--bk-label",
  display: "swap",
});
