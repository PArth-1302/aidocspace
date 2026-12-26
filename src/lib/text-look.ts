import { Mark, type Editor } from "@tiptap/core";

import {
  FONTS,
  HIGHLIGHTS,
  TEXT_COLORS,
  isOption,
  type FontKey,
  type HighlightKey,
  type TextColorKey,
} from "./formatting";

const NAME = "textLook";

export interface TextLookAttrs {
  font: FontKey | null;
  color: TextColorKey | null;
  mark: HighlightKey | null;
}

/** An attribute stored as a short key and drawn as a data attribute, only if the key is known. */
function keyAttribute(
  attribute: string,
  name: keyof TextLookAttrs,
  list: readonly { key: string }[],
) {
  return {
    default: null,
    parseHTML: (element: HTMLElement) => {
      const value = element.getAttribute(attribute);
      return isOption(list, value) ? value : null;
    },
    renderHTML: (attributes: Record<string, unknown>) => {
      const value = attributes[name];
      return isOption(list, value) ? { [attribute]: value } : {};
    },
  };
}

/** Font, text colour and highlight for a run of text. */
export const TextLook = Mark.create({
  name: NAME,
  addAttributes() {
    return {
      font: keyAttribute("data-font", "font", FONTS),
      color: keyAttribute("data-color", "color", TEXT_COLORS),
      mark: keyAttribute("data-mark", "mark", HIGHLIGHTS),
    };
  },
  parseHTML() {
    return [{ tag: "span[data-font]" }, { tag: "span[data-color]" }, { tag: "span[data-mark]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", HTMLAttributes, 0];
  },
});

export function readTextLook(editor: Editor): TextLookAttrs {
  const attrs = editor.getAttributes(NAME);
  const font: unknown = attrs["font"];
  const color: unknown = attrs["color"];
  const mark: unknown = attrs["mark"];
  return {
    font: isOption(FONTS, font) ? font : null,
    color: isOption(TEXT_COLORS, color) ? color : null,
    mark: isOption(HIGHLIGHTS, mark) ? mark : null,
  };
}

const isEmpty = (attrs: Record<string, unknown>) =>
  !attrs["font"] && !attrs["color"] && !attrs["mark"];

/** Changes one part of the look of the selected text (or of what is typed next). */
export function applyTextLook(editor: Editor, change: Partial<TextLookAttrs>): void {
  const chain = editor.chain().focus();
  if (editor.state.selection.empty) {
    const merged = { ...readTextLook(editor), ...change };
    if (isEmpty(merged)) chain.unsetMark(NAME).run();
    else chain.setMark(NAME, merged).run();
    return;
  }
  chain
    .setMark(NAME, change)
    .command(({ tr }) => {
      // Drop marks that no longer carry any look.
      const { from, to } = tr.selection;
      const stale: { from: number; to: number; mark: (typeof tr.doc.marks)[number] }[] = [];
      tr.doc.nodesBetween(from, to, (node, pos) => {
        for (const mark of node.marks) {
          if (mark.type.name === NAME && isEmpty(mark.attrs)) {
            stale.push({ from: pos, to: pos + node.nodeSize, mark });
          }
        }
      });
      for (const item of stale) tr.removeMark(item.from, item.to, item.mark);
      return true;
    })
    .run();
}
