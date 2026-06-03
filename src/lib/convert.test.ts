import { describe, expect, it } from "vitest";

import {
  UnsupportedFileError,
  extensionOf,
  fileToDocument,
  mdToHtml,
  titleFromFilename,
  txtToHtml,
} from "./convert";

describe("titleFromFilename", () => {
  it("strips the extension and tidies separators", () => {
    expect(titleFromFilename("meeting_notes-2026.md")).toBe("meeting notes 2026");
    expect(titleFromFilename("report.docx")).toBe("report");
  });

  it("falls back when the name is empty", () => {
    expect(titleFromFilename(".txt")).toBe("Untitled document");
  });
});

describe("extensionOf", () => {
  it("returns the lowercased extension", () => {
    expect(extensionOf("Notes.TXT")).toBe(".txt");
    expect(extensionOf("a.b.docx")).toBe(".docx");
    expect(extensionOf("noext")).toBe("");
  });
});

describe("txtToHtml", () => {
  it("splits blank-line-separated blocks into paragraphs", () => {
    expect(txtToHtml("Hello\n\nWorld")).toBe("<p>Hello</p><p>World</p>");
  });

  it("keeps single newlines as line breaks", () => {
    expect(txtToHtml("Line 1\nLine 2")).toBe("<p>Line 1<br>Line 2</p>");
  });

  it("escapes HTML so uploaded text can't inject markup", () => {
    expect(txtToHtml("<script>alert(1)</script>")).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>",
    );
  });

  it("never returns an empty string", () => {
    expect(txtToHtml("   ")).toBe("<p></p>");
  });
});

describe("mdToHtml", () => {
  it("converts common markdown to HTML", () => {
    const html = mdToHtml("# Title\n\n- one\n- two");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<li>one</li>");
  });

  it("converts bold and italic", () => {
    const html = mdToHtml("**bold** and *italic*");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
  });
});

describe("fileToDocument", () => {
  it("routes .txt files through the text converter", async () => {
    const result = await fileToDocument("notes.txt", Buffer.from("Hello\n\nWorld"));
    expect(result.title).toBe("notes");
    expect(result.html).toBe("<p>Hello</p><p>World</p>");
  });

  it("routes .md files through the markdown converter", async () => {
    const result = await fileToDocument("readme.md", Buffer.from("# Hi"));
    expect(result.html).toContain("<h1>Hi</h1>");
  });

  it("rejects unsupported file types", async () => {
    await expect(fileToDocument("image.png", Buffer.from(""))).rejects.toBeInstanceOf(
      UnsupportedFileError,
    );
  });
});
