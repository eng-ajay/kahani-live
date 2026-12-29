import {
  Anek_Bangla,
  Anek_Devanagari,
  Anek_Gujarati,
  Anek_Gurmukhi,
  Anek_Kannada,
  Anek_Latin,
  Anek_Malayalam,
  Anek_Odia,
  Anek_Tamil,
  Anek_Telugu,
  Rozha_One,
  Tiro_Devanagari_Hindi,
} from "next/font/google";

const latin = Anek_Latin({ variable: "--font-latin", subsets: ["latin"] });
const devanagari = Anek_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
});

// The browser loads one of these only when its script is on the page.
const tamil = Anek_Tamil({ variable: "--font-tamil", preload: false });
const telugu = Anek_Telugu({ variable: "--font-telugu", preload: false });
const kannada = Anek_Kannada({ variable: "--font-kannada", preload: false });
const malayalam = Anek_Malayalam({
  variable: "--font-malayalam",
  preload: false,
});
const bangla = Anek_Bangla({ variable: "--font-bangla", preload: false });
const gujarati = Anek_Gujarati({ variable: "--font-gujarati", preload: false });
const gurmukhi = Anek_Gurmukhi({ variable: "--font-gurmukhi", preload: false });
const odia = Anek_Odia({ variable: "--font-odia", preload: false });

/** The voice of the titles. */
const rozha = Rozha_One({
  weight: "400",
  subsets: ["latin", "devanagari"],
  variable: "--font-rozha",
});

/** Newspaper text, and the word "Live" in the name. */
const tiro = Tiro_Devanagari_Hindi({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin", "devanagari"],
  variable: "--font-tiro",
});

export const fontVariables = [
  latin,
  devanagari,
  tamil,
  telugu,
  kannada,
  malayalam,
  bangla,
  gujarati,
  gurmukhi,
  odia,
  rozha,
  tiro,
]
  .map((font) => font.variable)
  .join(" ");
