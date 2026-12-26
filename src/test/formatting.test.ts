import { generateHTML } from "@tiptap/core";
import { describe, expect, it } from "vitest";

import { documentExtensions } from "@/lib/editor-extensions";
import { DEFAULT_PAGE, parsePageSettings } from "@/lib/formatting";
import { htmlToDocument } from "@/lib/import";

describe("page settings", () => {
  it("uses the default look when nothing is stored", () => {
    expect(parsePageSettings({})).toEqual(DEFAULT_PAGE);
    expect(parsePageSettings(null)).toEqual(DEFAULT_PAGE);
    expect(parsePageSettings(["wide"])).toEqual(DEFAULT_PAGE);
  });

  it("keeps the choices the app offers", () => {
    expect(
      parsePageSettings({
        margin: "wide",
        font: "hand",
        paper: "cream",
        border: "double",
        borderColor: "blue",
      }),
    ).toEqual({ margin: "wide", font: "hand", paper: "cream", border: "double", borderColor: "blue" });
  });

  it("ignores values the app does not offer", () => {
    expect(
      parsePageSettings({ margin: "huge", font: "Comic Sans; color: red", border: 3 }),
    ).toEqual(DEFAULT_PAGE);
  });
});

describe("text look", () => {
  const withLook = (attrs: Record<string, unknown>) =>
    generateHTML(
      {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Hello", marks: [{ type: "textLook", attrs }] }],
          },
        ],
      },
      documentExtensions,
    );

  it("draws a known font, colour and highlight", () => {
    const html = withLook({ font: "hand", color: "red", mark: "yellow" });
    expect(html).toContain('data-font="hand"');
    expect(html).toContain('data-color="red"');
    expect(html).toContain('data-mark="yellow"');
  });

  it("never draws a look the app does not offer", () => {
    const html = withLook({ font: "x; position: fixed", color: "url(evil)", mark: "<b>" });
    expect(html).not.toContain("data-font");
    expect(html).not.toContain("data-color");
    expect(html).not.toContain("data-mark");
    expect(html).not.toContain("position");
  });

  it("keeps a look when HTML is turned into a document, and drops inline styles", () => {
    const doc = htmlToDocument(
      '<p><span data-font="script" style="position:fixed">Hi</span><span data-font="nope">there</span></p>',
    );
    const html = generateHTML(doc, documentExtensions);
    expect(html).toContain('data-font="script"');
    expect(html).not.toContain("nope");
    expect(html).not.toContain("style=");
  });
});

describe("stored formatting", () => {
  it("never turns stored link or code block values into classes", () => {
    const html = generateHTML(
      {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "site",
                marks: [
                  {
                    type: "link",
                    attrs: {
                      href: "https://example.com",
                      class: "fixed inset-0 z-50",
                      target: "_top",
                      rel: "x",
                    },
                  },
                ],
              },
            ],
          },
          {
            type: "codeBlock",
            attrs: { language: "x fixed inset-0 z-50" },
            content: [{ type: "text", text: "code" }],
          },
          {
            type: "orderedList",
            attrs: { start: 3, type: "zzz" },
            content: [
              { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "one" }] }] },
            ],
          },
        ],
      },
      documentExtensions,
    );
    expect(html).not.toContain("class=");
    expect(html).not.toContain("fixed");
    expect(html).not.toContain("_top");
    expect(html).not.toContain("zzz");
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('start="3"');
  });

  it("keeps links, code blocks and numbered lists when importing", () => {
    const html = generateHTML(
      htmlToDocument(
        '<p><a href="https://example.com" class="big">site</a></p><pre><code class="language-js">x</code></pre><ol start="2"><li><p>two</p></li></ol>',
      ),
      documentExtensions,
    );
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain("<pre><code>x</code></pre>");
    expect(html).toContain('start="2"');
    expect(html).not.toContain("class=");
  });
});

