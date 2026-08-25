// Server-only helpers for the persistent job_postings cache (Supabase). Used by
// the 12-hr refresh cron (/api/cron/refresh-jobs) and the feed read route
// (/api/jobs/list). Never import into a client component — getServiceSupabase()
// throws in the browser.

import type { Job, JobPosting } from './types'
import { getServiceSupabase } from './supabase'
import { roleCategory } from './roleCategory'
import { companyTier } from './companyTier'
import { parseLocation } from './jobLocation'

/** True when the server has the env vars needed to talk to the jobs DB. */
export function isJobsDbConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

/** Enrich a live Job with derived country / role-category / company-tier + freshness defaults. */
export function decorateJob(job: Job, now = new Date().toISOString()): JobPosting {
  const loc = parseLocation(job.location)
  return {
    ...job,
    country: loc.country,
    remote: job.remote || loc.remote,
    roleCategory: roleCategory(job.title), // title-only — descriptions are too noisy to classify
    companyTier: companyTier(job.company),
    firstSeenAt: job.postedAt || now,
    lastSeenAt: now,
    lastCheckedAt: now,
    postingStatus: 'open',
    closedAt: null,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToPosting(r: any): JobPosting {
  return {
    id: r.id, title: r.title, company: r.company ?? '', location: r.location ?? '', url: r.url,
    postedAt: r.posted_at ?? '', remote: !!r.remote, description: r.description ?? '', source: r.source,
    country: r.country ?? 'Unknown', roleCategory: r.role_category ?? 'Other', companyTier: r.company_tier ?? 'Startup',
    firstSeenAt: r.first_seen_at, lastSeenAt: r.last_seen_at, lastCheckedAt: r.last_checked_at,
    postingStatus: r.status ?? 'open', closedAt: r.closed_at ?? null,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toRow(job: Job, runAt: string): Record<string, any> {
  const loc = parseLocation(job.location)
  return {
    url: job.url, title: job.title, company: job.company, location: job.location,
    country: loc.country, remote: job.remote || loc.remote, source: job.source,
    role_category: roleCategory(job.title), company_tier: companyTier(job.company),
    posted_at: job.postedAt || null, description: job.description,
    // first_seen_at intentionally omitted → DB default on insert, preserved on conflict update
    last_seen_at: runAt, last_checked_at: runAt, status: 'open',
  }
}

/** Upsert fetched jobs (conflict on url). Returns rows written. */
export async function upsertJobs(jobs: Job[], runAt: string): Promise<{ upserted: number; error: string | null }> {
  if (!jobs.length) return { upserted: 0, error: null }
  const sb = getServiceSupabase()
  const rows = jobs.map(j => toRow(j, runAt))
  const { error } = await sb.from('job_postings').upsert(rows, { onConflict: 'url', ignoreDuplicates: false })
  return { upserted: error ? 0 : rows.length, error: error?.message ?? null }
}

/** Postings from the polled sources not seen this run → mark closed (the "still open?" check). */
export async function markClosedIfMissing(polledSources: string[], runAt: string): Promise<{ closed: number; error: string | null }> {
  if (!polledSources.length) return { closed: 0, error: null }
  const sb = getServiceSupabase()
  const { data, error } = await sb
    .from('job_postings')
    .update({ status: 'closed', closed_at: runAt })
    .in('source', polledSources)
    .lt('last_seen_at', runAt)
    .eq('status', 'open')
    .select('id')
  return { closed: data?.length ?? 0, error: error?.message ?? null }
}

export interface JobQuery {
  country?: string       // 'US' (default) | 'any'
  openOnly?: boolean     // default true
  limit?: number
}

/** Read cached postings, newest first. Coarse server filter (country/open); the client refines the rest. */
export async function queryJobs(q: JobQuery = {}): Promise<JobPosting[]> {
  const sb = getServiceSupabase()
  let sel = sb.from('job_postings').select('*').order('posted_at', { ascending: false, nullsFirst: false }).limit(q.limit ?? 300)
  if (q.country && q.country !== 'any') sel = sel.eq('country', q.country)
  if (q.openOnly !== false) sel = sel.eq('status', 'open')
  const { data, error } = await sel
  if (error) throw new Error(error.message)
  return (data ?? []).map(rowToPosting)
}
