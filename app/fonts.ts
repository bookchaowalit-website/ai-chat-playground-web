import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// The font variables sit on <html>: the App shell tokens live on :root and read them from there.
// Atkinson Hyperlegible Next carries prompts and answers; Chakra Petch, a squared scoreboard face, sets titles and lane plates.
export const bodySans = {
  variable: "ff-mb-body",
  preload: ["/fonts/atkinson-hyperlegible-next-latin.1e4cea71.woff2"],
};

export const plate = {
  variable: "ff-mb-plate",
  preload: [
    "/fonts/chakra-petch-600-latin.4d6d5f0b.woff2",
    "/fonts/chakra-petch-700-latin.3c2433eb.woff2",
  ],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
