import { describe, expect, it } from "vitest";

import {
  detectImportKind,
  htmlToDocument,
  ImportError,
  markdownToHtml,
  MAX_IMPORT_BYTES,
  textToHtml,
  titleFromFilename,
  validateImportFile,
} from "@/lib/import";

describe("file import", () => {
  it("accepts .txt, .md and .docx and rejects everything else", () => {
    expect(detectImportKind("notes.TXT")).toBe("txt");
    expect(detectImportKind("readme.md")).toBe("md");
    expect(detectImportKind("report.final.docx")).toBe("docx");
    expect(detectImportKind("photo.png")).toBeNull();
    expect(() => validateImportFile({ name: "photo.png", size: 10 })).toThrow(ImportError);
  });

  it("rejects files over 5 MB and empty files", () => {
    expect(() => validateImportFile({ name: "big.txt", size: MAX_IMPORT_BYTES + 1 })).toThrow(
      ImportError,
    );
    expect(() => validateImportFile({ name: "empty.txt", size: 0 })).toThrow(ImportError);
    expect(validateImportFile({ name: "ok.txt", size: MAX_IMPORT_BYTES })).toBe("txt");
  });

  it("names the document after the file", () => {
    expect(titleFromFilename("Q3 plan.docx")).toBe("Q3 plan");
    expect(titleFromFilename(".md")).toBe("Imported document");
  });

  it("turns plain text into paragraphs and never into markup", () => {
    const doc = htmlToDocument(textToHtml("First line\nsecond line\n\n<b>not bold</b>"));
    expect(doc.content).toHaveLength(2);
    expect(doc.content?.[0]?.type).toBe("paragraph");
    expect(doc.content?.[1]?.content).toEqual([{ type: "text", text: "<b>not bold</b>" }]);
  });

  it("keeps headings, lists and emphasis from Markdown", () => {
    const doc = htmlToDocument(
      markdownToHtml("# Title\n\nSome **bold** and *italic* text.\n\n- one\n- two\n\n1. first"),
    );
    const types = doc.content?.map((node) => node.type);
    expect(types).toEqual(["heading", "paragraph", "bulletList", "orderedList"]);
    expect(doc.content?.[0]?.attrs).toMatchObject({ level: 1 });
    const marks = doc.content?.[1]?.content?.flatMap((node) => node.marks?.map((m) => m.type) ?? []);
    expect(marks).toEqual(["bold", "italic"]);
    expect(doc.content?.[2]?.content).toHaveLength(2);
  });

  it("drops scripts and unsupported markup from imported content", () => {
    const doc = htmlToDocument('<p>Safe</p><script>alert(1)</script><img src="x" onerror="x()">');
    expect(JSON.stringify(doc)).not.toMatch(/script|onerror|alert/);
  });
});
