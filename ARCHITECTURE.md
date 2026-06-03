# Architecture & decisions

This note explains what I prioritized, the tradeoffs I made under the timebox, and why.

## Priorities

I treated three areas as the "depth" of the slice and everything else as supporting scaffolding:

1. **Access control that is actually correct.** Sharing is the feature most likely to be done superficially, so I made authorization a single, pure, unit-tested module and routed every read and write through it.
2. **A usable editing experience.** Rich text that feels coherent, with autosave, rather than a textarea with a few buttons.
3. **A clean file-import pipeline.** One normalization path that all three file types flow through.

## Shape of the system

One Next.js (App Router) application serves both the UI and the API. A single deployable unit means one repo, one build, one place to reason about auth — appropriate for this scope and far less operational surface than a separate SPA + API server.

```
Browser (React/TipTap)
      │  fetch
      ▼
Next.js route handlers ── Zod validate ── authz check ── Prisma ── PostgreSQL
      ▲
Server Components (dashboard, editor page) read directly via Prisma for first paint
```

## Key decisions and tradeoffs

### Content is stored as sanitized HTML, not ProseMirror JSON
TipTap can serialize to either. I chose HTML because it gives **one uniform import path**: `.txt`, `.md`, and `.docx` all become HTML (`marked`, `mammoth`, or escaped text), which TipTap loads directly. Storing JSON would have required a server-side ProseMirror schema + DOM to convert imported HTML into JSON — extra complexity for no benefit at this scope.

**Security implication, handled deliberately:** stored content is treated as untrusted. It is *never* injected via `dangerouslySetInnerHTML`. Both the editable and the read-only views render through TipTap, whose ProseMirror schema only admits known nodes/marks and drops `<script>`, event handlers, etc. So even a malicious uploaded file cannot execute — sanitization is a structural property of the render path, not a library I have to keep patched. Uploaded plain text is additionally HTML-escaped at import.

### Authorization is a pure module
`src/lib/authz.ts` is plain functions over plain data: `getRole(doc, shares, userId)` → `OWNER | EDITOR | VIEWER | null`, plus `canView`/`canEdit`/`canManage`. No DB, no request context. Every API route and the editor page derive permissions from this one place, and it's the most thoroughly tested code in the project. A viewer cannot edit; only an owner can share or delete; a non-collaborator gets `null`.

`loadDocumentForUser()` is the single read path: it fetches a document with its shares, computes the caller's role, and returns `null` if there's no access. **Missing documents and forbidden documents both surface as 404**, so the API never leaks whether a document exists to someone who shouldn't see it.

### Auth: credentials + JWT sessions
NextAuth v5 with a credentials provider and `strategy: "jwt"`. JWT sessions mean **no session table** — identity rides in a signed cookie — which keeps the schema to three tables and works cleanly on serverless. Real login (bcrypt-hashed passwords, seeded users) exists specifically so the sharing flow can be demonstrated with distinct accounts. Route protection is enforced server-side in pages and route handlers (`requireUser` / `getApiUser`) rather than in edge middleware, avoiding the well-known friction of running Prisma in the edge runtime.

### Data model: three tables
`User`, `Document` (owns the HTML content), and `DocumentShare` with a **composite primary key `(documentId, userId)`**. The composite key makes a grant naturally idempotent — re-sharing with someone upserts their role instead of creating duplicates. `onDelete: Cascade` keeps shares from outliving their document or user.

### Autosave
The editor debounces (~700ms) and `PATCH`es only what changed (title and/or content). This keeps writes cheap and the "All changes saved" status honest, without a save button. Edits from users without edit rights are blocked client-side (read-only editor) **and** server-side (`canEdit` check on PATCH).

## What I deliberately did *not* build

- **Real-time co-editing (CRDT/OT).** This is the single biggest piece of "real" Google Docs and a multi-day effort to do correctly. Out of scope for a focused slice; autosave + reopen covers the persistence requirement.
- **Comments, suggestions, version history.** Valuable but additive; cut to keep the core solid.
- **Granular roles / org-level access.** View vs edit is enough to demonstrate clear sharing intent.

## If I had more time (next 2–4 hours)
1. **Export** to Markdown and PDF (Markdown is nearly free given the HTML model).
2. **Presence indicator** — lightweight "who's viewing" via periodic heartbeat, short of full co-editing.
3. **Link sharing** — an "anyone with the link can view" mode alongside per-user grants.
4. An **end-to-end test** (Playwright) covering the share → second-user-sees-it flow, to complement the unit tests.
