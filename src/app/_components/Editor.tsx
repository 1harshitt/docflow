"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

import type { Role } from "@/lib/authz";
import ShareModal from "./ShareModal";

type SaveState = "idle" | "saving" | "saved" | "error";

export interface EditorDoc {
  id: string;
  title: string;
  content: string;
  role: Role;
}

interface EditorProps {
  doc: EditorDoc;
  canEdit: boolean;
  isOwner: boolean;
  shares: { userId: string; role: "EDITOR" | "VIEWER"; user: { name: string; email: string } }[];
  ownerName: string;
}

export default function Editor({ doc, canEdit, isOwner, shares, ownerName }: EditorProps) {
  const [title, setTitle] = useState(doc.title);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [shareOpen, setShareOpen] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Send a partial update (title and/or content) to the API.
  const persist = useCallback(
    async (payload: { title?: string; content?: string }) => {
      setSaveState("saving");
      try {
        const res = await fetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        setSaveState(res.ok ? "saved" : "error");
      } catch {
        setSaveState("error");
      }
    },
    [doc.id],
  );

  // Debounce saves so we PATCH ~once the user pauses, not on every keystroke.
  const scheduleSave = useCallback(
    (payload: { title?: string; content?: string }) => {
      if (!canEdit) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => persist(payload), 700);
    },
    [canEdit, persist],
  );

  const editor = useEditor({
    immediatelyRender: false, // avoid SSR hydration mismatch
    editable: canEdit,
    // StarterKit v3 already bundles underline, link, and lists — no separate
    // extensions needed. Underline ships enabled.
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] } })],
    content: doc.content,
    editorProps: {
      attributes: {
        class: "editor min-h-[60vh] focus:outline-none",
        "data-placeholder": "Start writing…",
      },
    },
    onUpdate: ({ editor }) => scheduleSave({ content: editor.getHTML() }),
  });

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  function onTitleChange(value: string) {
    setTitle(value);
    const trimmed = value.trim();
    if (trimmed) scheduleSave({ title: trimmed });
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-6 py-3">
          <Link href="/dashboard" className="text-sm text-muted hover:text-foreground">
            ← Docs
          </Link>
          <input
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            disabled={!canEdit}
            aria-label="Document title"
            className="min-w-0 flex-1 rounded-md px-2 py-1 text-base font-medium outline-none focus:bg-background disabled:bg-transparent"
          />
          <SaveIndicator canEdit={canEdit} role={doc.role} state={saveState} ownerName={ownerName} />
          {isOwner && (
            <button
              onClick={() => setShareOpen(true)}
              className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-white transition hover:bg-[var(--primary-hover)]"
            >
              Share
            </button>
          )}
        </div>

        {canEdit && editor && <Toolbar editor={editor} />}
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <div className="rounded-lg border border-border bg-surface px-8 py-6 shadow-sm">
          <EditorContent editor={editor} />
        </div>
      </main>

      {shareOpen && (
        <ShareModal
          documentId={doc.id}
          initialShares={shares}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}

function SaveIndicator({
  canEdit,
  role,
  state,
  ownerName,
}: {
  canEdit: boolean;
  role: Role;
  state: SaveState;
  ownerName: string;
}) {
  if (!canEdit) {
    return (
      <span className="text-xs text-muted">
        View only · shared by {ownerName}
      </span>
    );
  }
  const label =
    state === "saving"
      ? "Saving…"
      : state === "saved"
        ? "All changes saved"
        : state === "error"
          ? "Save failed — retrying on next edit"
          : role === "EDITOR"
            ? "Editing (shared)"
            : "";
  return (
    <span className={`text-xs ${state === "error" ? "text-red-600" : "text-muted"}`}>
      {label}
    </span>
  );
}

interface ToolbarProps {
  editor: NonNullable<ReturnType<typeof useEditor>>;
}

function Toolbar({ editor }: ToolbarProps) {
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      h1: editor.isActive("heading", { level: 1 }),
      h2: editor.isActive("heading", { level: 2 }),
      bullet: editor.isActive("bulletList"),
      ordered: editor.isActive("orderedList"),
    }),
  });

  return (
    <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-1 px-6 pb-2">
      <Btn on={active.bold} onClick={() => editor.chain().focus().toggleBold().run()} label="Bold">
        <span className="font-bold">B</span>
      </Btn>
      <Btn on={active.italic} onClick={() => editor.chain().focus().toggleItalic().run()} label="Italic">
        <span className="italic">I</span>
      </Btn>
      <Btn
        on={active.underline}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        label="Underline"
      >
        <span className="underline">U</span>
      </Btn>
      <Divider />
      <Btn
        on={active.h1}
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        label="Heading 1"
      >
        H1
      </Btn>
      <Btn
        on={active.h2}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        label="Heading 2"
      >
        H2
      </Btn>
      <Divider />
      <Btn
        on={active.bullet}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        label="Bulleted list"
      >
        • List
      </Btn>
      <Btn
        on={active.ordered}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        label="Numbered list"
      >
        1. List
      </Btn>
      <Divider />
      <Btn on={false} onClick={() => editor.chain().focus().undo().run()} label="Undo">
        ↶
      </Btn>
      <Btn on={false} onClick={() => editor.chain().focus().redo().run()} label="Redo">
        ↷
      </Btn>
    </div>
  );
}

function Btn({
  on,
  onClick,
  label,
  children,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()} // keep editor selection
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={on}
      className={`h-8 min-w-8 rounded px-2 text-sm transition ${
        on ? "bg-primary text-white" : "text-foreground hover:bg-background"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px bg-border" />;
}
