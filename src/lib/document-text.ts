import type { JSONContent } from "@tiptap/core";

/** The assistant reads at most this much of a document. */
export const MAX_ANALYSIS_CHARS = 60_000;

function inlineText(node: JSONContent): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(inlineText).join("");
}

function blockLines(node: JSONContent, prefix: string, out: string[]): void {
  switch (node.type) {
    case "heading": {
      const level = typeof node.attrs?.["level"] === "number" ? node.attrs["level"] : 1;
      const text = inlineText(node).trim();
      if (text) out.push(`${"#".repeat(level)} ${text}`);
      return;
    }
    case "paragraph":
    case "codeBlock": {
      const text = inlineText(node).trim();
      if (text) out.push(prefix + text);
      return;
    }
    case "bulletList":
    case "orderedList": {
      (node.content ?? []).forEach((item, index) => {
        const marker = node.type === "orderedList" ? `${index + 1}. ` : "- ";
        const lines: string[] = [];
        (item.content ?? []).forEach((child) => blockLines(child, "", lines));
        lines.forEach((line, lineIndex) =>
          out.push(prefix + (lineIndex === 0 ? marker : "  ") + line),
        );
      });
      return;
    }
    case "blockquote": {
      (node.content ?? []).forEach((child) => blockLines(child, `${prefix}> `, out));
      return;
    }
    default:
      (node.content ?? []).forEach((child) => blockLines(child, prefix, out));
  }
}

/** Turns a stored document into plain text, keeping headings, lists and quotes readable. */
export function documentToText(content: JSONContent): string {
  const out: string[] = [];
  blockLines(content, "", out);
  return out.join("\n\n");
}
