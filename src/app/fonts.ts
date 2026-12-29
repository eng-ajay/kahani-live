import {
  Anek_Devanagari,
  Anek_Latin,
  Rozha_One,
  Tiro_Devanagari_Hindi,
} from "next/font/google";
import localFont from "next/font/local";

const latin = Anek_Latin({ variable: "--font-latin", subsets: ["latin"] });
const devanagari = Anek_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
});

/*
 * The browser loads one of these only when its script is on the page. Each file
 * has the letters of that script and no Latin ones: with the Google version
 * Chrome fetches the Latin half of all eight fonts for a single Hindi word.
 */
const tamil = localFont({
  src: "./fonts/anek-tamil.woff2",
  variable: "--font-tamil",
  weight: "100 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+964-965,U+B82-BFA,U+200C-200D,U+20B9,U+25CC",
    },
  ],
});
const telugu = localFont({
  src: "./fonts/anek-telugu.woff2",
  variable: "--font-telugu",
  weight: "100 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+951-952,U+964-965,U+B83,U+C00-C7F,U+1CD5-1CD6,U+1CD8,U+1CDA,U+1CF2,U+200C-200D,U+25CC",
    },
  ],
});
const kannada = localFont({
  src: "./fonts/anek-kannada.woff2",
  variable: "--font-kannada",
  weight: "100 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+951-952,U+964-965,U+B83,U+C80-CF3,U+1CD0,U+1CD2-1CD3,U+1CDA,U+1CF2,U+1CF4,U+200C-200D,U+20B9,U+25CC,U+A830-A835",
    },
  ],
});
const malayalam = localFont({
  src: "./fonts/anek-malayalam.woff2",
  variable: "--font-malayalam",
  weight: "100 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+307,U+323,U+951-952,U+964-965,U+B83,U+D00-D7F,U+1CDA,U+1CF2,U+200C-200D,U+20B9,U+25CC,U+A830-A832",
    },
  ],
});
const bangla = localFont({
  src: "./fonts/anek-bangla.woff2",
  variable: "--font-bangla",
  weight: "100 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+951-952,U+964-965,U+980-9FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1,U+11DF0-11DF1",
    },
  ],
});
const gujarati = localFont({
  src: "./fonts/anek-gujarati.woff2",
  variable: "--font-gujarati",
  weight: "100 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+951-952,U+964-965,U+A80-AFF,U+200C-200D,U+20B9,U+25CC,U+A830-A839",
    },
  ],
});
const gurmukhi = localFont({
  src: "./fonts/anek-gurmukhi.woff2",
  variable: "--font-gurmukhi",
  weight: "100 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+951-952,U+964-965,U+A01-A76,U+200C-200D,U+20B9,U+25CC,U+262C,U+A830-A839",
    },
  ],
});
const odia = localFont({
  src: "./fonts/anek-odia.woff2",
  variable: "--font-odia",
  weight: "100 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+951-952,U+964-965,U+B01-B77,U+1CDA,U+1CF2,U+200C-200D,U+20B9,U+25CC",
    },
  ],
});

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
