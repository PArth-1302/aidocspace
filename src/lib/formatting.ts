/**
 * The looks a document can have. Documents store only these short keys, never raw CSS, so a
 * saved document cannot carry styling the app does not offer.
 */

export const FONT_GROUPS = ["Professional", "Stylized", "Handwritten"] as const;

export const FONTS = [
  { key: "serif", label: "Newsreader", group: "Professional" },
  { key: "sans", label: "IBM Plex Sans", group: "Professional" },
  { key: "classic", label: "Merriweather", group: "Professional" },
  { key: "display", label: "Playfair Display", group: "Stylized" },
  { key: "mono", label: "IBM Plex Mono", group: "Stylized" },
  { key: "hand", label: "Caveat", group: "Handwritten" },
  { key: "script", label: "Dancing Script", group: "Handwritten" },
] as const;

export const TEXT_COLORS = [
  { key: "red", label: "Red" },
  { key: "orange", label: "Orange" },
  { key: "green", label: "Green" },
  { key: "blue", label: "Blue" },
  { key: "purple", label: "Purple" },
  { key: "gray", label: "Gray" },
] as const;

export const HIGHLIGHTS = [
  { key: "yellow", label: "Yellow" },
  { key: "green", label: "Green" },
  { key: "blue", label: "Blue" },
  { key: "pink", label: "Pink" },
] as const;

export const MARGINS = [
  { key: "narrow", label: "Narrow" },
  { key: "normal", label: "Normal" },
  { key: "wide", label: "Wide" },
] as const;

export const PAPERS = [
  { key: "white", label: "White" },
  { key: "cream", label: "Cream" },
  { key: "mist", label: "Mist" },
  { key: "blush", label: "Blush" },
] as const;

export const BORDERS = [
  { key: "plain", label: "None" },
  { key: "line", label: "Line" },
  { key: "double", label: "Double" },
  { key: "bold", label: "Bold" },
] as const;

export const BORDER_COLORS = [
  { key: "ink", label: "Ink" },
  { key: "gray", label: "Gray" },
  { key: "blue", label: "Blue" },
  { key: "green", label: "Green" },
  { key: "red", label: "Red" },
  { key: "gold", label: "Gold" },
] as const;

type KeyOf<T extends readonly { key: string }[]> = T[number]["key"];

export type FontKey = KeyOf<typeof FONTS>;
export type TextColorKey = KeyOf<typeof TEXT_COLORS>;
export type HighlightKey = KeyOf<typeof HIGHLIGHTS>;
export type MarginKey = KeyOf<typeof MARGINS>;
export type PaperKey = KeyOf<typeof PAPERS>;
export type BorderKey = KeyOf<typeof BORDERS>;
export type BorderColorKey = KeyOf<typeof BORDER_COLORS>;

/** True when the value is one of the keys the list offers. */
export function isOption<T extends readonly { key: string }[]>(
  list: T,
  value: unknown,
): value is KeyOf<T> {
  return typeof value === "string" && list.some((option) => option.key === value);
}

export interface PageSettings {
  margin: MarginKey;
  font: FontKey;
  paper: PaperKey;
  border: BorderKey;
  borderColor: BorderColorKey;
}

export const DEFAULT_PAGE: PageSettings = {
  margin: "normal",
  font: "serif",
  paper: "white",
  border: "plain",
  borderColor: "ink",
};

/** Reads stored page settings; anything missing or unknown falls back to the default look. */
export function parsePageSettings(value: unknown): PageSettings {
  const raw: Record<string, unknown> =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const margin = raw["margin"];
  const font = raw["font"];
  const paper = raw["paper"];
  const border = raw["border"];
  const borderColor = raw["borderColor"];
  return {
    margin: isOption(MARGINS, margin) ? margin : DEFAULT_PAGE.margin,
    font: isOption(FONTS, font) ? font : DEFAULT_PAGE.font,
    paper: isOption(PAPERS, paper) ? paper : DEFAULT_PAGE.paper,
    border: isOption(BORDERS, border) ? border : DEFAULT_PAGE.border,
    borderColor: isOption(BORDER_COLORS, borderColor) ? borderColor : DEFAULT_PAGE.borderColor,
  };
}
