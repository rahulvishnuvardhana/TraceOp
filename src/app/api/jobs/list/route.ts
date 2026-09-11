// Feed read route. Returns decorated JobPosting[] with a graceful fallback:
//   1. If the jobs DB is configured AND has rows → serve the persistent, freshness-
//      checked cache (global; maintained by /api/cron/refresh-jobs).
//   2. Otherwise (local before deploy / empty cache) → live-fetch the caller's
//      tracked companies and decorate in-memory, so the page always works.
// Coarse country filter is applied here (default US); the client refines category /
// tier / posted-within / remote / search for instant response.

import { fetchJobs, SEED_BOARDS } from '@/lib/jobsSources'
import { queryJobs, decorateJob, isJobsDbConfigured } from '@/lib/jobsStore'
import type { Company, JobPosting } from '@/lib/types'
import { rateLimit, clientIp } from '@/lib/rateLimit'

export const maxDuration = 20

export async function POST(request: Request) {
  const rl = rateLimit(`jobs:${clientIp(request)}`, 100, 5 * 60 * 1000)
  if (!rl.ok) return Response.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } })

  let body: { companies?: Company[]; country?: string; limit?: number } = {}
  try { body = await request.json() } catch { /* empty body ok */ }
  const country = body.country || 'US'
  const limit = body.limit ?? 300

  // 1. DB path
  if (isJobsDbConfigured()) {
    try {
      const jobs = await queryJobs({ country, limit, openOnly: true })
      if (jobs.length) return Response.json({ jobs, source: 'db' })
      // empty cache → fall through to live so the user still sees something
    } catch {
      // DB error → fall through to live
    }
  }

  // 2. Live fallback
  const companies = Array.isArray(body.companies) && body.companies.length ? body.companies.slice(0, 40) : SEED_BOARDS
  const now = new Date().toISOString()
  const decorated: JobPosting[] = (await fetchJobs(companies)).map(j => decorateJob(j, now))
  const filtered = country === 'any' ? decorated : decorated.filter(j => j.country === country)
  return Response.json({ jobs: filtered.slice(0, limit), source: 'live' })
}
