import { generateJSON, type JSONContent } from "@tiptap/core";
import { marked } from "marked";

import { documentExtensions } from "./editor-extensions";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const IMPORT_ACCEPT = ".txt,.md,.markdown,.docx";
export const MAX_TITLE_LENGTH = 200;

export type ImportKind = "txt" | "md" | "docx";

export class ImportError extends Error {}

export function detectImportKind(filename: string): ImportKind | null {
  const ext = filename.toLowerCase().split(".").pop();
  if (ext === "txt") return "txt";
  if (ext === "md" || ext === "markdown") return "md";
  if (ext === "docx") return "docx";
  return null;
}

export function titleFromFilename(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, "").trim();
  return (base || "Imported document").slice(0, MAX_TITLE_LENGTH);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Blank lines separate paragraphs; single line breaks stay as line breaks. */
export function textToHtml(text: string): string {
  const paragraphs = text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.replace(/^\n+|\n+$/g, ""))
    .filter((block) => block.trim() !== "");
  if (paragraphs.length === 0) return "<p></p>";
  return paragraphs.map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`).join("");
}

export function markdownToHtml(markdown: string): string {
  return marked.parse(markdown, { async: false, gfm: true });
}

/** Keeps only the formatting the editor supports; anything else is dropped or flattened. */
export function htmlToDocument(html: string): JSONContent {
  return generateJSON(html, documentExtensions);
}

export function validateImportFile(file: { name: string; size: number }): ImportKind {
  const kind = detectImportKind(file.name);
  if (!kind) throw new ImportError("Only .txt, .md and .docx files can be imported.");
  if (file.size > MAX_IMPORT_BYTES) throw new ImportError("That file is larger than 5 MB.");
  if (file.size === 0) throw new ImportError("That file is empty.");
  return kind;
}

export async function fileToDocument(file: File): Promise<{ title: string; content: JSONContent }> {
  const kind = validateImportFile(file);
  let html: string;
  if (kind === "docx") {
    const mammoth = await import("mammoth/mammoth.browser");
    try {
      const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
      html = result.value;
    } catch {
      throw new ImportError("That Word file could not be read.");
    }
  } else {
    const text = await file.text();
    html = kind === "md" ? markdownToHtml(text) : textToHtml(text);
  }
  return { title: titleFromFilename(file.name), content: htmlToDocument(html) };
}
