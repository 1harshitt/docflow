# Submission contents

## What's included
| Item | Location |
|---|---|
| Source code | https://github.com/1harshitt/docflow |
| Setup & run instructions | [`README.md`](./README.md) |
| Architecture note | [`ARCHITECTURE.md`](./ARCHITECTURE.md) |
| AI workflow note | [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) |
| Walkthrough video (Loom) | https://www.loom.com/share/9df0b09d2b994e9da0b765887fb63e6a |
| Automated tests | `src/lib/authz.test.ts`, `src/lib/convert.test.ts` (run `npm run test`) |
| Database schema + seed | `prisma/schema.prisma`, `prisma/seed.ts` |
| Environment template | `.env.example` |

## Live deployment
- **URL:** https://docflow-rust.vercel.app
- No payment or signup required to review.

## Test accounts (for the sharing flow)
| Email | Password |
|---|---|
| `alex@docflow.app` | `password123` |
| `bailey@docflow.app` | `password123` |

Alex owns two documents and shares them with Bailey (one **edit**, one **view-only**). Bailey owns one private document. Logging in as each account demonstrates the owned-vs-shared distinction and the view-vs-edit permission difference. The login page also has one-click demo buttons.

## How to run locally
See [`README.md`](./README.md). Short version:
```bash
npm install
cp .env.example .env      # then set DATABASE_URL and AUTH_SECRET
npm run db:setup          # create tables + seed demo data
npm run dev
```

## Feature status
**Working end to end**
- Email/password auth (seeded users)
- Create, rename, edit, reopen documents
- Rich text: bold, italic, underline, H1–H3, bulleted/numbered lists, undo/redo
- Autosave with save-status indicator
- File import: `.txt`, `.md`, `.docx` → new editable document (5 MB limit, type-validated)
- Share by email with **view** or **edit** roles; revoke access
- Dashboard separates *Owned by you* from *Shared with you* with role badges
- Access control enforced on every read and write (server-side)
- PostgreSQL persistence

**Incomplete / intentionally deprioritized**
- Real-time multi-cursor co-editing
- Comments / suggestion mode
- Version history
- Granular permissions beyond view/edit

**What I'd build next with another 2–4 hours**
- Export to Markdown and PDF
- Presence indicator (who else is viewing)
- Public link-sharing mode
- A Playwright end-to-end test for the cross-user share flow
