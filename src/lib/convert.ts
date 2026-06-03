import { marked } from "marked";
import mammoth from "mammoth";

// File import pipeline. Every supported format is normalized to an HTML string
// that TipTap can load directly. The output is treated as untrusted: it is only
// ever rendered by re-parsing through TipTap's ProseMirror schema, which strips
// scripts/event handlers, so no separate sanitizer dependency is needed.

export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export class UnsupportedFileError extends Error {
  constructor(public ext: string) {
    super(`Unsupported file type "${ext || "unknown"}". Allowed: .txt, .md, .docx`);
    this.name = "UnsupportedFileError";
  }
}

const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export function extensionOf(filename: string): string {
  return (filename.match(/\.[^.\\/]+$/)?.[0] ?? "").toLowerCase();
}

export function titleFromFilename(filename: string): string {
  const base = filename
    .replace(/\.[^.\\/]+$/, "")
    .replace(/[._-]+/g, " ")
    .trim();
  return base || "Untitled document";
}

/** Plain text -> paragraphs, preserving blank-line breaks and single newlines. */
export function txtToHtml(text: string): string {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const html = blocks
    .map((b) => b.trim())
    .filter((b) => b.length > 0)
    .map((b) => `<p>${escapeHtml(b).replace(/\n/g, "<br>")}</p>`)
    .join("");
  return html || "<p></p>";
}

export function mdToHtml(md: string): string {
  const html = marked.parse(md, { async: false }) as string;
  return html.trim() || "<p></p>";
}

export async function docxToHtml(buffer: Buffer): Promise<string> {
  const { value } = await mammoth.convertToHtml({ buffer });
  return value.trim() || "<p></p>";
}

/** Convert an uploaded file into a draft document ({ title, html }). */
export async function fileToDocument(
  filename: string,
  buffer: Buffer,
): Promise<{ title: string; html: string }> {
  const ext = extensionOf(filename);
  let html: string;
  switch (ext) {
    case ".txt":
      html = txtToHtml(buffer.toString("utf8"));
      break;
    case ".md":
      html = mdToHtml(buffer.toString("utf8"));
      break;
    case ".docx":
      html = await docxToHtml(buffer);
      break;
    default:
      throw new UnsupportedFileError(ext);
  }
  return { title: titleFromFilename(filename), html };
}
