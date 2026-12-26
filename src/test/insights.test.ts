import { getSchema } from "@tiptap/core";
import { describe, expect, it } from "vitest";

import { documentToText } from "@/lib/document-text";
import { documentExtensions } from "@/lib/editor-extensions";
import { canAsk, canReview, canUseLenses, isOutdated } from "@/lib/insights";
import { findQuoteRange } from "@/lib/source-highlight";

const content = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Launch plan" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "We will launch in " },
        { type: "text", marks: [{ type: "bold" }], text: "March" },
        { type: "text", text: ". Priya owns the “pricing page”." },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Book the venue" }] }],
        },
      ],
    },
  ],
};

describe("assistant access", () => {
  it("lets every reader use lenses and ask questions", () => {
    expect((["owner", "editor", "viewer"] as const).map(canUseLenses)).toEqual([true, true, true]);
    expect((["owner", "editor", "viewer"] as const).map(canAsk)).toEqual([true, true, true]);
    expect([canUseLenses("none"), canAsk("none")]).toEqual([false, false]);
  });

  it("lets only the owner and editors run a review", () => {
    expect((["owner", "editor", "viewer", "none"] as const).map(canReview)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});

describe("assistant results", () => {
  it("are outdated only once the document is saved again", () => {
    expect(isOutdated("2026-12-26T10:00:00Z", "2026-12-26T10:00:00+00:00")).toBe(false);
    expect(isOutdated("2026-12-26T10:00:00Z", "2026-12-26T10:00:05Z")).toBe(true);
  });
});

describe("reading a document", () => {
  it("turns it into plain text with headings and lists", () => {
    expect(documentToText(content)).toBe(
      "## Launch plan\n\nWe will launch in March. Priya owns the “pricing page”.\n\n- Book the venue",
    );
  });

  it("finds a quoted sentence across formatting, case and quote style", () => {
    const doc = getSchema(documentExtensions).nodeFromJSON(content);
    const range = findQuoteRange(doc, 'we will launch in march. Priya owns the "pricing page"');
    expect(range).not.toBeNull();
    if (!range) return;
    expect(doc.textBetween(range.from, range.to)).toBe(
      "We will launch in March. Priya owns the “pricing page”",
    );
  });

  it("reports nothing for words that are not in the document", () => {
    const doc = getSchema(documentExtensions).nodeFromJSON(content);
    expect(findQuoteRange(doc, "We will launch in April")).toBeNull();
  });
});
