import CodeBlock from "@tiptap/extension-code-block";
import Link from "@tiptap/extension-link";
import OrderedList from "@tiptap/extension-ordered-list";
import StarterKit from "@tiptap/starter-kit";

import { TextLook } from "./text-look";

const LIST_TYPES = ["1", "a", "A", "i", "I"];

/** Links always open the same way and never carry a stored class. */
const SafeLink = Link.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      target: { default: null, parseHTML: () => null, renderHTML: () => ({ target: "_blank" }) },
      rel: {
        default: null,
        parseHTML: () => null,
        renderHTML: () => ({ rel: "noopener noreferrer nofollow" }),
      },
      class: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
    };
  },
}).configure({ openOnClick: false });

/** Code blocks are drawn without the stored language, which would otherwise become a class. */
const SafeCodeBlock = CodeBlock.extend({
  renderHTML() {
    return ["pre", ["code", 0]];
  },
});

const SafeOrderedList = OrderedList.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      type: {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const value = element.getAttribute("type");
          return value && LIST_TYPES.includes(value) ? value : null;
        },
        renderHTML: (attributes: Record<string, unknown>) => {
          const value = attributes["type"];
          return typeof value === "string" && LIST_TYPES.includes(value) ? { type: value } : {};
        },
      },
    };
  },
});

/**
 * The formatting DocSpace documents support. Shared by the editor and file import. Stored
 * values never reach the page as classes or styles: each one is checked or fixed here.
 */
export const documentExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: false,
    codeBlock: false,
    orderedList: false,
  }),
  SafeLink,
  SafeCodeBlock,
  SafeOrderedList,
  TextLook,
];
