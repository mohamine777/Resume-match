# ResumeMatch — AI Resume & Job Match Analyzer

**Explainable resume-to-job comparison with a structured AI workflow.**

![Next.js](https://img.shields.io/badge/Next.js-111827?style=flat-square&logo=nextdotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-16A36A?style=flat-square&logo=supabase&logoColor=white) ![Gemini](https://img.shields.io/badge/Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

ResumeMatch is a full-stack SaaS web application that tells you, in plain language and with
numbers, how well your resume fits a specific job description. Upload a text-based PDF resume,
paste the posting, and get:

- An **explainable match score** (0–100) with reasoning
- **Matched vs. missing skills and keywords**
- **Experience and education alignment** analysis
- **Actionable bullet-point suggestions** for improving the resume

Built with Next.js (App Router), Supabase (Postgres + Auth + RLS + private Storage), and
Google Gemini. The UI is designed to accommodate Arabic and English (RTL/LTR layout) with a modern
design-token system (light/dark mode) built on Tailwind CSS.

---

## Table of Contents

1. [Project status](#project-status)
2. [Key features](#key-features)
3. [Engineering highlights](#engineering-highlights)
4. [Technology stack](#technology-stack)
5. [Architecture overview](#architecture-overview)
6. [How the resume-matching workflow works](#how-the-resume-matching-workflow-works)
7. [Project structure](#project-structure)
8. [Prerequisites](#prerequisites)
9. [Local installation and setup](#local-installation-and-setup)
10. [Environment variables](#environment-variables)
11. [Supabase project configuration](#supabase-project-configuration)
12. [How to apply SQL migrations](#how-to-apply-sql-migrations)
13. [Supabase Auth and RLS setup](#supabase-auth-and-rls-setup)
14. [Gemini API configuration](#gemini-api-configuration)
15. [Development server commands](#development-server-commands)
16. [Linting, type-checking, testing, and build](#linting-type-checking-testing-and-build)
17. [Deployment](#deployment)
18. [Security and privacy considerations](#security-and-privacy-considerations)
19. [Troubleshooting](#troubleshooting)
20. [Limitations and roadmap](#limitations-and-roadmap)
21. [Contributing](#contributing)
22. [License](#license)
23. [Author](#author)

---

## Project status

### Implemented features

- **Auth flows** — sign up, sign in, sign out, password reset, protected routes via middleware.
- **Resume upload** — text-based PDF only; validated by magic bytes server-side; stored in a
  **private** Supabase Storage bucket; text extracted server-side with `unpdf`.
- **Job description analysis** — posted to `/api/analysis` which applies atomic monthly credit
  consumption, then calls Google Gemini server-side with a strict Zod-validated structured
  output schema.
- **Results page** — animated score ring, matched/missing skills and keywords, experience
  alignment, strengths, recommendations, bullet suggestions, and a downloadable text report.
- **Dashboard, History, Settings, Pricing** — pages consuming real Supabase data; delete
  resume cascades delete of its analyses; usage counter shown on the dashboard.
- **Dark/light mode toggle** with pre-paint theme script (no flash), persisted in localStorage.
- **Design system** — Tailwind tokens (indigo primary, accent/warning/danger palettes, 8px
  spacing grid), skeleton loaders, focus rings, hover micro-interactions.

### Previously documented automated checks

The results below are from the project's prior verification notes. Run the commands locally to confirm the current build; this documentation change does not rerun them.

| Check         | Command            | Result                         |
| ------------- | ------------------ | ------------------------------ |
| Lint          | `npm run lint`     | 0 errors, 3 harmless warnings  |
| Type-check    | `npm run typecheck`| 0 errors                       |
| Unit tests    | `npm test`         | 17 passed (2 suites)           |
| Production build | `npm run build` | 0 errors, all routes compiled  |

### ⏳ Planned / not implemented

- Real Stripe (or similar) subscription integration — the pricing page is UI-only today.
- DOCX resume support (PDF only for now).
- Resume editor with inline rewrite and re-analysis diffing.
- Email notifications (weekly match digest).
- Team/organization accounts.

---

## Key features

| Feature | Where |
|---|---|
| Analyze matching score between a resume and a JD | `src/app/analysis/[id]/page.tsx` |
| Identify matched & missing skills / keywords | same page, from Gemini's structured JSON |
| Show experience alignment | same page |
| PDF resume upload with drag and drop | `src/app/analyze/page.tsx` |
| Monthly usage limits enforced with an atomic SQL RPC | `supabase/migrations/0001_init.sql` |
| PDF text extraction (no browser PDF parsing) | `src/lib/pdf.ts` |
| Zod-validated Gemini responses | `src/lib/gemini/schema.ts` |
| Magic-byte PDF validation (server-side) | `src/lib/validation.ts` |
| Private resume storage with signed 60-second URLs | `src/app/api/resume/[id]/file/route.ts` |
| Dashboard history & settings pages | `src/app/` |

---

## Engineering highlights

- **Privacy-aware design:** private resume storage, signed download URLs, and database row-level security.
- **Structured AI pipeline:** server-side PDF extraction, input checks and Zod validation of Gemini responses.
- **SaaS workflow:** protected pages, analysis history and atomic credit tracking in PostgreSQL.
- **Quality checks:** lint, type checking, Vitest tests and production build scripts.

Explore [application routes](src/app/), [AI schema and utilities](src/lib/), [SQL migrations](supabase/migrations/), and [tests](tests/).

---

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript 5.7, Tailwind CSS 3 |
| UI Icons | lucide-react |
| Backend | Next.js API routes server-only, Node runtime |
| Database | PostgreSQL via Supabase |
| Auth | Supabase Auth (email/password + magic link-ready callbacks) |
| Storage | Supabase Storage (private bucket, signed URLs) |
| AI | Google Gemini (`gemini-2.5-flash` by default, overridable via env) |
| PDF parsing | `unpdf` — no native binaries needed |
| Validation | Zod — both user inputs and Gemini outputs |
| Tests | Vitest |
| Linting | ESLint 9 + `next/core-web-vitals` + `next/typescript` |

---

## Architecture overview

```
Browser (client, React)
  ↓ fetch with Supabase session cookie
Next.js API routes (Node serverless)
  ├─ middleware.ts → session refresh, auth guard
  ├─ /api/resume        → PDF validation → upload → text extraction → DB insert
  ├─ /api/analysis      → consume credit atomically → call Gemini → validate → insert
  ├─ /api/resume/[id]/file → generate 60-sec signed URL for private resume
  └─ /api/usage         → this month's consumed credits + plan limit
  ↓ uses
Supabase (Postgres + Auth + Storage)
  - profiles, plans, resumes, job_analyses, usage_records tables
  - RLS on all user-owned tables (users only touch their OWN rows)
  - private storage bucket with user-id-prefixed storage paths
  ↓ Google Gemini
  - called ONLY from server code, never from the browser
  - responses validated by Zod before insertion
```

---

## How the resume-matching workflow works

1. **Sign up / sign in** — Supabase Auth creates a `profiles` row via a DB trigger.
2. **Upload resume (PDF)** — the client posts to `/api/resume`; the server:
   - Validates the file by **magic bytes** (`%PDF-`), not by the client MIME name/type.
   - Enforces size caps (`MAX_RESUME_MB`).
   - Extracts text with `unpdf` (server-side only).
   - Uploads the original file to the **private** `resumes` bucket under a
     user-ID-prefixed storage path.
   - Saves metadata + extracted text in the `resumes` table via RLS-scoped query.
3. **Paste job description** — client posts to `/api/analysis` with `resumeId` + JD text.
4. **Atomic credit check** — a DB function `consume_analysis_credits()` runs first:
   - Requires authentication via `auth.uid()`.
   - Uses an advisory transaction lock + a bounded monthly `usage_records` count.
   - Returns remaining credits or 0 → the API responds `402 monthly_limit_reached`.
5. **Gemini analysis** — server-side call with a strict system prompt and structured JSON
   output (`responseMimeType: application/json`). The response is **validated against a Zod
   schema** before being saved; invalid outputs are rejected (never rendered raw).
6. **Store and render** — analysis is persisted in `job_analyses`. The client renders an
   animated score ring, matched vs. missing chips, experience alignment, strengths, a list
   of concrete bullet suggestions, and a "Download report" (generated client-side).
7. **Retention & cleanup** — deleting a resume (in `/settings`) removes its Storage object
   and cascades deletion of all its analyses.

---

## Project structure

Real top-level layout (trimmed — see actual files in the repo for the full picture):

```
resume-matcher/
├── supabase/
│   └── migrations/
│       ├── 0001_init.sql       # tables, trigger, plan seeds, credit RPC
│       ├── 0002_rls.sql        # RLS policies on all user-owned tables
│       └── 0003_bucket.sql     # private storage bucket + owner-scoped policies
├── src/
│   ├── app/
│   │   ├── page.tsx                              # Landing
│   │   ├── login/ signup/ reset-password/        # Auth pages
│   │   ├── auth/callback/                        # Supabase code exchange
│   │   ├── dashboard/ analyze/ analysis/[id]/    # App pages
│   │   ├── history/ settings/ pricing/           # App pages
│   │   ├── api/
│   │   │   ├── resume/route.ts                   # upload + text extraction
│   │   │   ├── resume/[id]/route.ts              # delete resume (cascades analyses)
│   │   │   ├── resume/[id]/file/route.ts         # 60-sec signed URL
│   │   │   ├── analysis/route.ts                 # consume credit + Gemini + persist
│   │   │   ├── analysis/[id]/route.ts            # delete a single analysis
│   │   │   └── usage/route.ts                    # remaining monthly credits
│   │   ├── layout.tsx, globals.css
│   ├── components/
│   │   ├── ui.tsx            # Button/Card/Badge/Chip/ScoreRing/Skeleton/…
│   │   ├── nav.tsx           # sticky navbar with theme toggle
│   │   ├── theme-toggle.tsx  # dark/light mode with localStorage persistence
│   │   └── auth-form.tsx     # shared auth forms
│   ├── lib/
│   │   ├── supabase/         # server, browser, admin (service-role) clients, session helper, types
│   │   ├── gemini/           # prompt builder, Zod schema, server-only client
│   │   ├── pdf.ts            # unpdf-based server-side PDF extraction
│   │   ├── validation.ts     # PDF magic bytes + zod input schemas
│   │   ├── usage.ts          # plan/usage helpers
│   │   └── api-helpers.ts    # `requireUser()` etc.
│   └── middleware.ts         # Supabase session refresh + protected-route guard
├── tests/
│   ├── gemini-schema.test.ts # validates the Gemini response zod schema
│   └── pdf-validation.test.ts# tests magic-byte validation logic
├── .env.example
├── eslint.config.mjs
├── next.config.ts, postcss.config.mjs, tailwind.config.ts, tsconfig.json
├── vitest.config.ts
├── package.json, package-lock.json
└── README.md
```

---

## Prerequisites

- **Node.js ≥ 20** (Node 22 recommended)
- **npm ≥ 10** (only npm has been tested; the project uses a `package-lock.json`)
- A **Supabase project** (free tier works) — see [Project configuration](#supabase-project-configuration)
- A **Google Gemini API key** (free tier available) — see [Gemini configuration](#gemini-api-configuration)

---

## Local installation and setup

```bash
git clone https://github.com/mohamine777/Resume-match.git
cd Resume-match
npm install

# 1. Apply Supabase migrations (see section below) — before starting the app!
# 2. Create your .env.local from the template and fill in real values:
cp .env.example .env.local

# 3. Start the dev server
npm run dev
# → open http://localhost:3000
```

---

## Environment variables

Copy `.env.example` to `.env.local` and fill in real values. **Placeholders only here.**

| Variable | Where it lives | Purpose | Example (placeholder) |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Frontend + server | Supabase project URL | `https://xxxxxxxx||||.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Frontend + server | Anon (publishable) key; RLS protects data | `eyJhbGciOi...` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Bypasses RLS for privileged server operations | `eyJhbGciOi...` |
| `GEMINI_API_KEY` | **Server only** | Google Gemini API key | `AIza...` |
| `GEMINI_MODEL` | Server | Optional Gemini model override | `gemini-2.5-flash` |
| `NEXT_PUBLIC_FREE_MONTHLY_LIMIT` | Frontend | Display value: free plan monthly analyses | `3` |
| `NEXT_PUBLIC_PRO_MONTHLY_LIMIT` | Frontend | Display value: pro plan monthly analyses | `50` |
| `NEXT_PUBLIC_PRO_PRICE_USD` | Frontend | Display value: pro plan monthly price | `9` |
| `MAX_RESUME_MB` | Server | Server-enforced max PDF size | `5` |
| `MAX_JOB_DESCRIPTION_CHARS` | Server | Server-enforced max JD length | `20000` |
| `NEXT_PUBLIC_SITE_URL` | Both | Absolute app URL, used in auth email links | `http://localhost:3000` |

⚠️ Never place any secret (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) in a variable
prefixed with `NEXT_PUBLIC_` — Next.js inlines those into the browser bundle, making them
public. The server-only database admin client is loaded from `src/lib/supabase/admin.ts` and
imported only from server code (`src/app/api/**`).

---

## Supabase project configuration

Create or select **your own** Supabase project at <https://supabase.com/dashboard>.

1. From **Project Settings → API** copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` *(server only — never commit)*
2. Under **Authentication → Providers**, keep **Email** enabled (password auth is used).
3. Under **Authentication → URL Configuration**, set:
   - Site URL: your local dev URL (`http://localhost:3000`) or production domain.
   - Redirect URLs should include `http://localhost:3000/auth/callback` (and the production
     equivalent).

---

## How to apply SQL migrations

The repository ships 3 migration files under [supabase/migrations/](supabase/migrations/).
They must be **applied in order**. Two options — pick one:

### Option A — Supabase SQL Editor (no CLI needed)

1. Open the SQL Editor in your own Supabase project dashboard
2. Copy the whole content of
   [0001_init.sql](supabase/migrations/0001_init.sql) into the editor → **Run**.
3. Repeat for [0002_rls.sql](supabase/migrations/0002_rls.sql) → **Run**.
4. Repeat for [0003_bucket.sql](supabase/migrations/0003_bucket.sql) → **Run**.
5. Verify: **Table editor** shows `profiles`, `plans`, `resumes`, `job_analyses`,
   `usage_records`. **Storage** shows a **private** `resumes` bucket.

### Option B — Supabase CLI

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

> ⚠️ These migrations are **idempotent-safe for a fresh project** but will error if a table
> already exists with a different shape. Never run destructive SQL against an existing
> database without a backup. Snapshot first:
> `npx supabase db dump --data-only > backup.sql`

---

## Supabase Auth and RLS setup

- **Row Level Security is enabled on every user-owned table** — `profiles`, `resumes`,
  `job_analyses`, `usage_records` — see [0002_rls.sql](supabase/migrations/0002_rls.sql).
- Every policy checks `auth.uid()` so users can **only read/update/delete their own rows**.
- The `plans` table is intentionally readable by anyone (public pricing config), but the
  **server** still enforces the plan limit (atoms via `consume_analysis_credits()`).
- Resumes are stored in a **private Storage bucket**; each file path is prefixed with the
  uploading user's ID; all four Storage policies (select/insert/update/delete) verify the
  bucket + user-prefix match — see [0003_bucket.sql](supabase/migrations/0003_bucket.sql).
- Resume files are **never** served publicly: the app generates a 60-second signed URL
  server-side, bound to the requesting user (row is first checked with RLS).

---

## Gemini API configuration

1. Create an API key at <https://aistudio.google.com/apikey>.
2. Set it in `.env.local`:
   ```env
   GEMINI_API_KEY=your-key-here
   # optional
   GEMINI_MODEL=gemini-2.5-flash
   ```
3. The key is read **only** in `src/lib/gemini/client.ts` (a `"server-only"` module) — it is
   never sent to the browser, never appears in client code, and is never logged.
4. The endpoint used: `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`
   with `responseMimeType: application/json` for **structured output**, then validated by
   Zod (`src/lib/gemini/schema.ts`) before any storage or rendering.

---

## Development server commands

```bash
npm run dev          # run the Next.js dev server on http://localhost:3000
# with the --port flag:
npm run dev -- --port 4000     # e.g. port 4000
```

The first request to a page compiles it on demand (Next.js dev-mode behavior) — that's normal
and won't happen in the production build.

---

## Linting, type-checking, testing, and build

```bash
npm run lint         # ESLint (Next.js config) — 0 errors expected
npm run typecheck    # tsc --noEmit — 0 errors expected
npm test             # Vitest unit tests (17 tests, 2 suites) — all pass expected
npm run test:watch   # Vitest in watch mode
npm run build        # production build — every route should compile
npm start            # serve the compiled production app
```

> Tests validate **unit-level** logic (schema parsing, PDF magic bytes). Full end-to-end
> flows (auth, RLS, storage, usage caps) require a configured Supabase project and are not
> covered by Vitest.

---

## Deployment

### Vercel (recommended, one-command)

This is a standard Next.js App Router project and deploys cleanly to Vercel:

1. Push to GitHub (this repository).
2. On <https://vercel.com>, **Add New → Project → Import** this repository.
3. Framework will auto-detect as **Next.js**; Build Command `next build` is default.
4. Add all the environment variables from the table above in **Project → Settings →
   Environment Variables** (including the two server-only secrets).
5. Set `NEXT_PUBLIC_SITE_URL` to the final Vercel URL (e.g. `https://yourapp.vercel.app`).
6. In **Supabase → Authentication → URL Configuration**, add the Vercel redirect URL
   `https://yourapp.vercel.app/auth/callback`.
7. Deploy. First build takes ~2 minutes.

### Docker / other platforms

Any environment that supports `node >= 20` + `npm install && npm run build && npm start`
will work. No native binaries are required (PDF parsing comes from `unpdf`, which is
pure JS).

---

## Security and privacy considerations

- **Never commit** `.env`, `.env.local`, or any key. The `.gitignore` excludes
  `.env*` patterns.
- Resumes are stored privately and served only through **60-second signed URLs** after an
  RLS-bound ownership check.
- **RLS is enabled on all user-owned tables**; a leaked anonymous key alone cannot read
  another user's data.
- PDF type/size validation is **server-side only** and by magic bytes (not the
  client-supplied filename or MIME header).
- Gemini responses are validated with Zod — prompt-injection output never goes straight
  to `innerHTML`.
- Monthly usage is enforced **atomically server-side** (SQL function with advisory
  transaction lock), preventing concurrent-request bypass of the free-tier cap.
- No key is ever logged; errors are logged without PII.
- Gemini may reject/hallucinate: outputs that fail the Zod schema are rejected (never
  stored or shown to the user).
- The app **does not claim** to be an ATS-certified scoring tool or a hiring predictor.

### If a secret was committed by accident

1. **Rotate immediately**:
   - Supabase: **Project Settings → API → Regenerate service_role / anon key**.
   - Gemini: <https://aistudio.google.com/apikey> → delete and recreate the key.
2. Remove the file from Git history (rewriting history also requires force-push — only do
   this on your own fork/branch, never on shared bases):
   ```bash
   git filter-repo --invert-paths --path .env.local
   # push with --force is required here since history was rewritten
   ```
   Repoint any deployed environment to the new keys. Removing the file only from the
   **latest commit** is **not sufficient** — the secret remains in older commits.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY is not set` on server | `.env.local` missing or incomplete | Copy `.env.example` → `.env.local` and fill values |
| `GEMINI_API_KEY is not configured` (HTTP 503) | Gemini key missing | Add `GEMINI_API_KEY` to `.env.local` |
| `monthly_limit_reached` (HTTP 402) | Free plan's 3 analyses consumed | Wait / upgrade in `/pricing`, or bump the limit in the `plans` table |
| `Resume has no extractable text` | Scanned/image-only PDF | Use a text-based PDF (not a scan) |
| Blank page / redirect loop to `/login` | Auth cookies blocked or misconfigured redirect URLs in Supabase | Add `http://localhost:3000/auth/callback` to Supabase → Authentication → Redirect URLs |
| Build fails with type errors | Node/npm version too old | Use Node ≥ 20 |
| `npm run dev` slow first page load | Next.js on-demand compilation | Normal; the production build is pre-compiled |
| RLS denies everything in Supabase Studio | SQL editor bypasses RLS only with service-role key | The app uses anon+RLS; if it seems broken, check `auth.uid()` policies and that you're signed in |

---

## Limitations and roadmap

### Current limitations

- **PDF only** — DOCX/other resume formats are not supported yet.
- Clients cannot upload very large PDFs (5 MB cap, server-enforced).
- The **pricing page is UI-only** — no real billing/subscription backend yet. Plan upgrades
  must be done by manually flipping `profiles.plan` in the DB or by adding your own
  payment integration.
- No e-mail customization, no magic-link-only login (password auth is used).
- Gemini responses are bounded by the model's limits; the Zod schema will reject
  unexpectedly shaped outputs (fail-safe, not fail-open).

### Roadmap

1. DOCX / TXT resume support.
2. Real payment/subscription integration (Stripe) with webhook-driven plan changes.
3. Resume editor: rewrite weak bullet points inline and re-analyze.
4. Side-by-side diffing between two analyses of the same JD.
5. Team/organization accounts with seat management.
6. First-page-every-time performance: SSR where it helps + edge caching for the landing.

---

## Contributing

1. Fork the repo, create a feature branch `git checkout -b feat/your-thing`.
2. Run all the checks before opening a PR:
   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   ```
3. Keep PRs small and focused; one feature per PR.
4. Follow the existing code style (TypeScript strict, no `any` unless unavoidable, 2-space,
   ECMAScript modules).
5. Don't commit secrets or environment files. Add tests for any new non-trivial logic.

---

## License

No LICENSE file has been added yet, so **no license is granted** — this currently means
"all rights reserved" under default copyright law. If you'd like to use or redistribute
this code, please contact the author, or ask the author to add a LICENSE file (for example
MIT or Apache-2.0).

---

## Author

**Mohamine** — [GitHub: mohamine777](https://github.com/mohamine777)

- Repository: <https://github.com/mohamine777/Resume-match>
- Deployment URL listed in the repository: [ResumeMatch](https://resume-match-rho-seven.vercel.app) (runtime availability not verified here).

---

Explore more projects on [@mohamine777](https://github.com/mohamine777).
