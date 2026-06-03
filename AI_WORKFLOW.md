# AI workflow note

This is an AI-forward role, so here is an honest account of how AI tooling was used on this build — and, just as importantly, where I overrode it.

> Fill in the exact tool name(s) you want to report in the first line below before submitting.

## Tools used
- **An AI coding assistant** (in-IDE / chat-based) for scaffolding, boilerplate, and rubber-ducking design tradeoffs.
- Standard non-AI tooling did the verification: TypeScript compiler, `next build`, and the Vitest suite.

## Where AI materially sped things up
- **Boilerplate I've written many times:** the NextAuth v5 credentials config, Prisma client singleton, Zod schemas, and the repetitive route-handler error plumbing. Generating these from a clear spec saved an hour of typing I'd otherwise do by rote.
- **Library-specific glue:** the exact TipTap v3 wiring (`useEditor` + `useEditorState` for reactive toolbar state, `immediatelyRender: false` to avoid the SSR hydration mismatch) and the `mammoth`/`marked` import calls. AI is good at recalling current API surfaces so I don't have to round-trip to docs.
- **Docs drafting:** first drafts of this README/architecture note, which I then edited for accuracy.

## What I changed or rejected
- **Storage format.** The assistant's default suggestion was to store ProseMirror JSON. I rejected it: it forces a server-side HTML→JSON conversion for the file-import path. I switched to storing sanitized HTML so all three upload types share one normalization path, and documented the security reasoning.
- **Edge middleware auth.** An initial suggestion put route protection in Next.js middleware. That drags Prisma/bcrypt into the edge runtime and breaks. I moved protection to server components and route handlers instead.
- **Over-eager dependencies.** Suggestions to add a dedicated HTML sanitizer (DOMPurify/sanitize-html) and a heavier auth setup were dropped — sanitization is already guaranteed by rendering through TipTap's schema, and a session-table adapter was unnecessary with JWT sessions. Fewer dependencies, less to maintain.
- **Generic AI styling.** I trimmed the first-pass UI toward a calmer, more intentional layout rather than the default gradient-heavy output.

## How I verified correctness, UX, and reliability
- **Correctness of the part that matters most (access control):** written as pure functions and covered by unit tests, including the negative cases — a viewer cannot edit, a non-collaborator gets no access, and forbidden/missing both return 404 so existence isn't leaked. I did not take the AI's word that the authz was right; I encoded the rules as tests.
- **File conversion:** unit tests assert the txt/markdown output, filename→title behavior, HTML-escaping of uploaded text, and rejection of unsupported types.
- **Type + build safety:** `tsc --noEmit` and a full `next build` both pass clean.
- **UX:** exercised the real flows manually — create, format, rename, autosave, reopen after refresh, upload each file type, and the share flow across the two seeded accounts (Alex shares → Bailey sees it with the right permission; a viewer's editor is read-only).

The throughline: I used AI to move fast on the parts that are well-trodden, and kept human judgment on the parts that carry risk — data model, security boundary, and dependency choices — verifying each with tests and builds rather than trust.
