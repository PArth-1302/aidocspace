import { Extension, type Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export interface TextRange {
  from: number;
  to: number;
}

const highlightKey = new PluginKey<DecorationSet>("sourceHighlight");

function normalizeChar(char: string): string {
  if (/\s/.test(char)) return " ";
  if (char === "\u2018" || char === "\u2019") return "'";
  if (char === "\u201c" || char === "\u201d") return '"';
  const lower = char.toLowerCase();
  return lower.length === 1 ? lower : char;
}

function normalize(text: string): string {
  let out = "";
  for (const char of text) {
    const next = normalizeChar(char);
    if (next === " " && out.endsWith(" ")) continue;
    out += next;
  }
  // Drop an ellipsis at either end and one pair of quotes wrapped around the whole passage.
  const trimmed = out.trim().replace(/^(…|\.{3})\s*|\s*(…|\.{3})$/g, "");
  return /^(["']).*\1$/.test(trimmed) ? trimmed.slice(1, -1).trim() : trimmed;
}

/**
 * Finds where a quoted passage sits in the document. Matching ignores case, spacing and curly
 * quotes. A long quote that is not found word for word falls back to its opening words.
 */
export function findQuoteRange(doc: ProseMirrorNode, quote: string): TextRange | null {
  const needle = normalize(quote);
  if (needle.length < 3) return null;
  const needles = needle.length > 48 ? [needle, needle.slice(0, 40)] : [needle];

  for (const target of needles) {
    let found: TextRange | null = null;
    doc.descendants((node, pos) => {
      if (found) return false;
      if (!node.isTextblock) return true;
      let text = "";
      const positions: number[] = [];
      node.forEach((child, offset) => {
        const start = pos + 1 + offset;
        const chars = child.isText ? Array.from(child.text ?? "") : [" "];
        let at = start;
        for (const char of chars) {
          const next = normalizeChar(char);
          if (!(next === " " && text.endsWith(" "))) {
            text += next;
            positions.push(at);
          }
          at += char.length;
        }
      });
      const index = text.indexOf(target);
      if (index >= 0) {
        const from = positions[index];
        const last = positions[index + target.length - 1];
        if (from !== undefined && last !== undefined) found = { from, to: last + 1 };
      }
      return false;
    });
    if (found) return found;
  }
  return null;
}

/** Marks passages in the document without changing what is saved. */
export const SourceHighlight = Extension.create({
  name: "sourceHighlight",
  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: highlightKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, current) {
            const ranges = tr.getMeta(highlightKey) as TextRange[] | undefined;
            if (!ranges) return current.map(tr.mapping, tr.doc);
            return DecorationSet.create(
              tr.doc,
              ranges.map((range) =>
                Decoration.inline(range.from, range.to, { class: "source-highlight" }),
              ),
            );
          },
        },
        props: {
          decorations: (state) => highlightKey.getState(state) ?? DecorationSet.empty,
        },
      }),
    ];
  },
});

/** Highlights the given quotes and returns how many were found in the document. */
export function highlightQuotes(editor: Editor, quotes: string[]): number {
  const ranges = quotes
    .map((quote) => findQuoteRange(editor.state.doc, quote))
    .filter((range): range is TextRange => range !== null);
  editor.view.dispatch(editor.state.tr.setMeta(highlightKey, ranges));
  return ranges.length;
}

export function clearHighlights(editor: Editor): void {
  editor.view.dispatch(editor.state.tr.setMeta(highlightKey, []));
}
