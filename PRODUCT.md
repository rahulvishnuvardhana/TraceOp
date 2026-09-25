# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Northeastern University graduate students (broadly) hunting two kinds of opportunity at once: research/teaching assistantships (RA/TA) with professors, and co-op / internship roles with companies. They juggle many professor outreaches and job applications under time pressure. A large share are international students on F-1 visas, so work-authorization (CPT/OPT) and graduation-date constraints materially gate what they can even apply to. The product currently runs single-user and local-first, seeded with one reference student's verified profile, but it is intended as a product for any such student (multi-user auth and per-user storage are not built yet).

## Product Purpose

An AI copilot that moves a student toward actually securing an RA/TA or co-op position, not just tracking one. It discovers opportunities (faculty by research area, company roles), assesses fit honestly, drafts grounded outreach and tailored resumes, and tracks the pipeline from first contact to offer. Success means more and better-targeted applications sent, and positions secured, with nothing on any document the student cannot defend in an interview.

## Positioning

Three things a neighboring job/RA tracker could not truthfully copy without changing what it is: (1) it never fabricates: skills, metrics, titles, credentials, and dates come only from the student's verified facts, and it raises a gap question instead of inventing; (2) it is built only on sanctioned, public data sources (OpenAlex, NSF, NIH, public company ATS boards), never scraping LinkedIn or university directories; (3) it is eligibility-aware first (F-1/CPT, sponsorship, graduation-date, degree level, schedule) and agent-drivable through its own MCP server.

## Operating Context

The student works from their own tools and mailbox: they paste a job description or search public boards, review AI drafts, send outreach from their own Outlook (prefilled compose link, nothing auto-sends), mark replies themselves, and follow up. Northeastern-specific context is part of the workflow: College of Engineering faculty, Workday postings, the OGS/international-student office for work authorization, and the student's class schedule. Because a real interview can expose any exaggeration, the operating rule is honesty that survives scrutiny.

## Capabilities and Constraints

Capabilities: professor outreach tracker; Faculty Radar (discover Northeastern faculty by research area via OpenAlex); Job discovery feed (real roles from Greenhouse/Lever/Ashby public boards, fit-scored); Co-op workflow that assesses fit, drafts a hiring-manager pitch, and gives provenance-tagged resume tailoring with explicit gap questions; an Overview analytics dashboard; and an MCP server exposing search/assess/pitch/tailor tools.

Constraints (durable): sanctioned/public data only, no scraping of restricted sites; never fabricate; Northeastern-focused for now (faculty discovery, prompts, and eligibility are NU/F-1 specific); local-first with no authentication yet (the multi-user product intent implies future auth and per-user storage, explicitly undecided); generation via Google Gemini (free tier), embeddings via free/open-source models; local development currently requires Node 22 (a Turbopack dev issue on Node 24, though build and serve work on 24).

## Brand Commitments

The name "TraceOp" / "TraceOp" is a working name only and is explicitly NOT committed; future work may propose a rename. Voice is direct and honest: it tells the student the truth about their odds and their gaps rather than flattering them. No other binding brand assets have been established.

## Evidence on Hand

Real, sanctioned data sources are wired and live-verified: OpenAlex returns real Northeastern faculty by area, and public ATS boards return thousands of real open roles. The seeded reference account uses one real student's verified profile (contact, education, Hexaware experience, projects) as ground truth. There are no testimonials, customers, benchmarks, pricing, or deployment claims, and future work must not fabricate any; unknown numbers are placeholders the student fills in.

## Product Principles

1. Never fabricate. Every skill, metric, credential, title, and date must be real; when something is missing, ask a gap question or leave a bracketed placeholder rather than inventing. The student would rather lose an application than be caught in an interview.
2. Sanctioned data only. Discover and enrich exclusively from open/public sources; never scrape LinkedIn or university directories.
3. Eligibility first. Surface work-authorization, sponsorship, graduation-date, degree, and schedule blockers before spending effort on a role.
4. The student stays in control. Draft and one-click send from the student's own mailbox; nothing goes out unreviewed.
5. Move toward the offer. Be outcome-focused and constructively optimistic, even when the honest answer is a weak fit or a graceful decline.

## Accessibility & Inclusion

International students on F-1 are first-class users; eligibility and work-authorization awareness is a product requirement, not an afterthought. Communication the product drafts must stay honest and non-deceptive.
