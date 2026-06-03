# DocFlow

A lightweight collaborative document editor — create rich-text documents, import files, and share them with other users with view or edit access.

Built as a focused, production-shaped slice rather than a Google Docs clone. The goal was depth in a few areas (editing UX, sharing/access control, file import) over shallow coverage everywhere.

**Live demo:** https://docflow-rust.vercel.app
**Walkthrough video:** https://www.loom.com/share/9df0b09d2b994e9da0b765887fb63e6a

---

## What it does

- **Documents** — create, rename, edit, and reopen documents in the browser. Autosaves as you type.
- **Rich text** — bold, italic, underline, H1/H2/H3 headings, bulleted and numbered lists, undo/redo.
- **File import** — upload a `.txt`, `.md`, or `.docx` file and it becomes a new editable document.
- **Sharing** — a document has one owner; the owner can grant other users **view** or **edit** access by email. The dashboard clearly separates *Owned by you* from *Shared with you*, with a role badge on each.
- **Persistence** — documents and shares live in PostgreSQL; everything survives refresh and formatting is preserved.
- **Auth** — real email/password login (seeded demo accounts) so the multi-user sharing flow is demonstrable.

### Supported upload types

| Type | Behavior |
|------|----------|
| `.txt` | Plain text → paragraphs |
| `.md`  | Markdown → formatted HTML (headings, lists, bold/italic) |
| `.docx`| Word document → HTML via `mammoth` |

Max upload size: **5 MB**. Other types are rejected with a clear message in the UI.

---

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript — one deployable app for UI + API |
| Editor | TipTap (ProseMirror) |
| Database | PostgreSQL via Prisma 6 |
| Auth | Auth.js (NextAuth v5), credentials + JWT sessions |
| Validation | Zod |
| File parsing | `mammoth` (docx), `marked` (md) |
| Tests | Vitest |
| Hosting | Vercel + Neon (both free) |

---

## Run it locally

### Prerequisites
- Node.js 18.18+ (built on Node 24)
- A PostgreSQL database. The easiest free option is **[Neon](https://neon.tech)** — create a project and copy the connection string. (Any Postgres works.)

### 1. Install
```bash
npm install
```

### 2. Configure environment
Copy the example and fill it in:
```bash
cp .env.example .env
```
Set:
- `DATABASE_URL` — your Postgres connection string
- `AUTH_SECRET` — generate one with `npx auth secret` or `openssl rand -base64 32`

### 3. Create the schema and seed demo data
```bash
npm run db:setup
```
This runs `prisma db push` (creates tables) and seeds two demo users with sample documents.

### 4. Start the app
```bash
npm run dev
```
Open http://localhost:3000.

### Demo accounts
| Email | Password | Notes |
|---|---|---|
| `alex@docflow.app` | `password123` | Owns 2 docs; shares them with Bailey |
| `bailey@docflow.app` | `password123` | Owns 1 doc; has 1 edit-share and 1 view-share from Alex |

Log in as **Alex** to see ownership + sharing; log in as **Bailey** to see the same documents appear under *Shared with you* with the correct view/edit permissions. The login screen also has one-click demo buttons.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (`prisma generate` + `next build`) |
| `npm run test` | Run the Vitest suite |
| `npm run db:push` | Apply the Prisma schema to the database |
| `npm run db:seed` | Seed demo users and documents |
| `npm run db:setup` | `db:push` + `db:seed` |

---

## Tests

```bash
npm run test
```
Covers the two pieces where a bug would actually cause harm:
- **Authorization** (`src/lib/authz.test.ts`) — owner/editor/viewer/no-access resolution and capability checks, including that a viewer cannot escalate to edit.
- **File conversion** (`src/lib/convert.test.ts`) — txt/markdown → HTML, filename → title, HTML escaping of uploaded text, and rejection of unsupported types.

---

## Project structure

```
src/
  auth.ts                      NextAuth (credentials + JWT)
  lib/
    authz.ts                   pure role/permission logic (the security core)
    convert.ts                 file → HTML import pipeline
    documents.ts               single shared document read path (doc + role)
    validation.ts              Zod input schemas
    prisma.ts, session.ts, api.ts
  app/
    login/                     login page + form
    dashboard/                 owned vs shared lists, create/upload actions
    documents/[id]/            editor page
    api/                       documents, sharing, upload, auth route handlers
    _components/               Editor, ShareModal, SignOutButton
prisma/
  schema.prisma                User, Document, DocumentShare
  seed.ts                      demo data
```

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for design decisions and tradeoffs, and [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) for how AI tooling was used.

---

## Status: working / incomplete / next

**Working end to end:** login, create/rename/edit/reopen, rich-text formatting, autosave, file import (txt/md/docx), share by email with view/edit roles, owned-vs-shared dashboard, access control enforced on every read and write, persistence.

**Intentionally deprioritized:** real-time multi-cursor co-editing, comments/suggestions, version history, and granular permission tiers beyond view/edit. These were cut to keep the core slice solid within the timebox.

**With another 2–4 hours:** add Markdown/PDF export, a presence indicator (who else has the doc open), and a public "anyone with the link can view" share mode.
