# TraceOp

**An honest AI copilot for the Northeastern RA/TA and co-op hunt.**

Live: [v0-traceop.vercel.app](https://v0-traceop.vercel.app)

TraceOp turns the research-assistant, teaching-assistant, and co-op search into one calm control room. It discovers real opportunities (company roles and faculty), scores your fit honestly, drafts grounded outreach and tailored resumes, and tracks the whole pipeline from first contact to offer, under one hard rule: **nothing goes on any document that you cannot defend in an interview.**

Built for Northeastern graduate students, a large share of whom are international (F-1) students for whom work-authorization and graduation-date constraints gate what they can even apply to.

---

## Why it is different

Three things a generic job/RA tracker cannot truthfully copy:

1. **Never fabricates.** Skills, metrics, titles, credentials, and dates come only from your verified profile and your own master resume. When something is missing, it raises a gap question or leaves a bracketed placeholder instead of inventing.
2. **Sanctioned, public data only.** Discovery and enrichment use open sources (OpenAlex, public ATS boards, NSF, NIH, and public college directories). No scraping of gated sites.
3. **Eligibility-first.** Work authorization (F-1 / CPT / OPT / sponsorship), graduation-date cutoffs, degree level, and schedule conflicts are surfaced *before* you spend effort on a role.

The copilot is also multi-user: every account is grounded only in that user's own profile, isolated by row-level security.

---

## Features

| Surface | What it does |
|---|---|
| **Overview** | A live analytics dashboard for the whole search (response rate, interviews, offers, pipeline) with a ranked "do next" queue: follow-ups due, roles to assess, interviews to prep. |
| **Jobs** | Live co-op / internship roles pulled from public ATS boards (Greenhouse, Lever, Ashby, Workday), categorized by role and company tier, refreshed on a schedule, fit-scored to your profile, with eligibility and sponsorship awareness and a level filter (intern / entry / senior). |
| **Faculty** | A searchable directory of **2,693 Northeastern faculty across 7 colleges** (COE, Khoury, COS, CSSH, Bouvé, DMSB, Law), each with a department, title, campus, fit score, and a link to their faculty page. Plus live discovery by research area via OpenAlex. Emails are real where the college publishes them; otherwise a convention guess is clearly flagged with a `*`. |
| **Papers** | Paste an arXiv link and get a builder's brief: the problem, the method, the real results, the tech stack, and exactly how to build on it, plus a grounded chat that admits what the paper does not cover. |
| **Outreach** | Track every professor contact from first email to reply. Draft grounded outreach emails and send them from your own mailbox (a prefilled compose link, nothing auto-sends). Auto follow-up flags when a thread goes quiet. |
| **Co-op** | Paste a job description for an honest fit read, a targeted hiring-manager pitch, and a provenance-tagged tailored resume, with gaps surfaced instead of invented. |
| **Resume** | Upload your master resume once; get a tailored, ATS-aware version per job with a fit score, a requirements-vs-you table, and keyword gaps, every bullet traceable to a real fact. |

Accounts verify Northeastern affiliation, and an in-app feedback + rating widget captures user input.

---

## Tech stack

- **Framework:** Next.js 16 (App Router, Turbopack, React 19, TypeScript)
- **Auth + data:** Supabase (`@supabase/ssr`, Postgres, row-level security, pgvector)
- **AI:** Google Gemini via the [Vercel AI SDK](https://sdk.vercel.ai) (`ai`, `@ai-sdk/google`), streamed; grounded per-user
- **Embeddings / RAG:** `all-MiniLM-L6-v2` via Transformers.js (local, no API cost), stored in pgvector (`kb_chunks`) for outreach best-practice grounding
- **Agent interface:** an MCP server exposing search / assess / pitch / tailor tools (`mcp/traceop-mcp.mjs`)
- **UI:** Tailwind v4, Recharts, Motion; a dark "signal room" design system (neon-green on near-black, one accent) documented in `DESIGN.md`
- **Scraping / enrichment:** OpenAlex, public ATS APIs, college WordPress REST APIs and sitemaps, Firecrawl
- **Testing:** Vitest (unit) and Playwright (end-to-end)
- **Hosting:** Vercel (with a scheduled cron to refresh job postings) + Vercel Web Analytics (cookieless, consent-gated)

---

## Project structure

```text
src/
  app/
    (app)/            # Authed app: dashboard, jobs, faculty, research (Papers),
                      #   professors (Outreach), coop, resume, account
    (auth)/           # login, signup, password reset
    api/              # ai, jobs, faculty, research, resume, resume-tailor,
                      #   feedback, verify-neu, cron, state, ... (route handlers)
    page.tsx          # Public marketing landing
  components/         # UI, landing, dashboard, faculty, shell, drawers
  lib/                # supabase clients, fit scoring, RAG/embeddings, prompts,
                      #   storage/sync, eligibility, copilot grounding, types
scripts/              # faculty scrapers, KB seeding, campus harvest
supabase/             # SQL migrations + feature SQL (profiles, feedback, ...)
mcp/                  # MCP server (agent tools)
tests/                # Vitest unit tests
```

---

## Getting started

### Prerequisites
- Node.js 20.x or 22.x
- A Supabase project (Postgres + pgvector + Auth)
- A Google Generative AI API key (Gemini)

### Install

```bash
npm install
```

### Environment

Create `.env.local` (never commit secrets):

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...        # server-only

# AI (Google Gemini, free tier)
GOOGLE_GENERATIVE_AI_API_KEY=...

# Site + cron
NEXT_PUBLIC_SITE_URL=http://localhost:3000
CRON_SECRET=...                      # protects the job-refresh cron

# Optional
FIRECRAWL_API_KEY=...                # faculty/data scraping scripts
RESEND_API_KEY=...                   # transactional email (e.g. NEU verification)
EMAIL_FROM=TraceOp <noreply@yourdomain>
```

Without Supabase configured, the app runs in a local-first fallback (no auth, directory features limited).

### Database

Apply the SQL in `supabase/migrations/` (and the feature SQL in `supabase/`) via the Supabase SQL editor or the Supabase CLI.

### Run

```bash
npm run dev        # http://localhost:3000
```

---

## Scripts

```bash
npm run dev        # start the dev server
npm run build      # production build
npm start          # run the production build
npm run lint       # eslint
npm test           # vitest (unit)
npm run e2e        # playwright (end-to-end)
npm run mcp        # start the MCP server

# Data (one-time / maintenance)
node scripts/scrape-neu-faculty.mjs          # harvest faculty (6 colleges via WP REST)
node scripts/scrape-coe-sitemap.mjs --upsert # harvest COE from its faculty sitemap
node scripts/seed-kb.mjs                     # embed the outreach best-practices corpus
```

---

## Testing

- **Unit:** `npm test` (Vitest) covers pure logic (fit scoring, eligibility, faculty parsing, email-domain checks, resume scoring, ...).
- **End-to-end:** `npm run e2e` (Playwright) covers the authed flows.

---

## Deployment

Deployed on Vercel. Push to the default branch to deploy. A scheduled cron (protected by `CRON_SECRET`) refreshes job postings. AI, resume, and research routes set `maxDuration` for streamed generations, and the heavy embedder is lazy-loaded so serverless routes boot cleanly.

---

## Principles (the product's contract)

1. Never fabricate. Every skill, metric, credential, title, and date must be real.
2. Sanctioned data only. Open and public sources, never gated scraping.
3. Eligibility first. Surface work-authorization and date blockers before effort.
4. The user stays in control. Draft and one-click send from your own mailbox; nothing goes out unreviewed.
5. Move toward the offer. Be outcome-focused, even when the honest answer is a weak fit.

---

## Disclaimer

TraceOp is an independent tool and is **not affiliated with or endorsed by Northeastern University**. It uses only public, sanctioned data sources. Faculty emails marked with `*` are best-guesses from the standard address format and should be confirmed on the faculty page before sending. The project name is a working name and may change.
