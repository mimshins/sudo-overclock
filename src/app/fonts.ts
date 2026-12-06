/*
 * Site typefaces, self-hosted through next/font: the files are downloaded at
 * build time and served from this origin, so readers never request Google
 * Fonts.
 */

import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";

/*
 * Display face: undefined medium (SIL OFL-1.1). Self-hosted, unmodified.
 * Scoped to the wordmark and h1/h2 via --font-display; see docs/design-language.
 */
const displayFont = localFont({
  src: "./fonts/undefined-medium.woff2",
  variable: "--font-display-family",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: true,
  fallback: [
    "ui-monospace",
    "SFMono-Regular",
    "Menlo",
    "Consolas",
    "monospace",
  ],
});

/* Text face: JetBrains Mono (SIL OFL-1.1), the variable font. */
const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  style: ["normal"],
  variable: "--font-mono-family",
  display: "swap",
  fallback: [
    "ui-monospace",
    "SFMono-Regular",
    "Menlo",
    "Monaco",
    "Consolas",
    "monospace",
  ],
});

/*
 * Its italics, declared apart so they are not preloaded on every page: only
 * emphasis inside posts uses them. Both declarations emit the same
 * `JetBrains Mono` family, so the italic faces need no class of their own and
 * load when first used.
 */
const monoItalicFont = JetBrains_Mono({
  subsets: ["latin"],
  style: ["italic"],
  display: "swap",
  preload: false,
  fallback: [
    "ui-monospace",
    "SFMono-Regular",
    "Menlo",
    "Monaco",
    "Consolas",
    "monospace",
  ],
});

export { displayFont, monoFont, monoItalicFont };
