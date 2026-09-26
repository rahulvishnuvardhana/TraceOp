// Discovery-feed data layer. Pulls open roles ONLY from public ATS JSON endpoints
// (Greenhouse, Lever, Ashby) that companies publish for embedding their own job
// boards — no auth, no scraping, no LinkedIn/Indeed. Normalize functions are pure
// and unit-tested against captured fixtures; fetchJobs() does the network fan-out.

import type { Job, JobSource, Company } from './types'

// Server-side seed list the 12-hr refresh cron polls (a superset of DEFAULT_FOLLOWS,
// server-safe — this module has no 'use client'). Invalid slugs simply return [].
export const SEED_BOARDS: Company[] = [
  { source: 'greenhouse', slug: 'stripe', label: 'Stripe' },
  { source: 'greenhouse', slug: 'databricks', label: 'Databricks' },
  { source: 'greenhouse', slug: 'coinbase', label: 'Coinbase' },
  { source: 'greenhouse', slug: 'robinhood', label: 'Robinhood' },
  { source: 'greenhouse', slug: 'gitlab', label: 'GitLab' },
  { source: 'greenhouse', slug: 'airbnb', label: 'Airbnb' },
  { source: 'ashby', slug: 'openai', label: 'OpenAI' },
  { source: 'ashby', slug: 'ramp', label: 'Ramp' },
  { source: 'ashby', slug: 'notion', label: 'Notion' },
  { source: 'ashby', slug: 'linear', label: 'Linear' },
  { source: 'lever', slug: 'palantir', label: 'Palantir' },
  // Workday tenants (POST cxs API). slug = tenant; host + site are required.
  { source: 'workday', slug: 'micron', label: 'Micron', host: 'micron.wd1.myworkdayjobs.com', site: 'External' },
  { source: 'workday', slug: 'globalfoundries', label: 'GlobalFoundries', host: 'globalfoundries.wd1.myworkdayjobs.com', site: 'External' },
  { source: 'workday', slug: 'copart', label: 'Copart', host: 'copart.wd12.myworkdayjobs.com', site: 'copart' },
  { source: 'workday', slug: 'northwesternmutual', label: 'Northwestern Mutual', host: 'northwesternmutual.wd5.myworkdayjobs.com', site: 'corporate-careers' },
]

export function stripHtml(html: string): string {
  if (!html) return ''
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&rsquo;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

const cap = (s: string, n = 8000) => (s.length > n ? s.slice(0, n) : s)

export function endpointFor(c: Company): string {
  switch (c.source) {
    case 'greenhouse': return `https://boards-api.greenhouse.io/v1/boards/${c.slug}/jobs?content=true`
    case 'lever':      return `https://api.lever.co/v0/postings/${c.slug}?mode=json`
    case 'ashby':      return `https://api.ashbyhq.com/posting-api/job-board/${c.slug}?includeCompensation=false`
    case 'workday':    return `https://${c.host}/wday/cxs/${c.slug}/${c.site}/jobs`
  }
}

// Workday's "postedOn" is a relative string ("Posted Today", "Posted 5 Days Ago",
// "Posted 30+ Days Ago"). Convert to an approximate ISO date for the freshness filter.
export function parseWorkdayPostedOn(s: string): string {
  const t = (s || '').toLowerCase()
  const now = Date.now()
  if (t.includes('today')) return new Date(now).toISOString()
  if (t.includes('yesterday')) return new Date(now - 864e5).toISOString()
  const days = t.match(/(\d+)\+?\s*days?\s*ago/)
  if (days) return new Date(now - Number(days[1]) * 864e5).toISOString()
  const months = t.match(/(\d+)\+?\s*months?\s*ago/)
  if (months) return new Date(now - Number(months[1]) * 30 * 864e5).toISOString()
  return ''
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeWorkday(json: any, c: Company): Job[] {
  const list = Array.isArray(json?.jobPostings) ? json.jobPostings : []
  const base = `https://${c.host}`
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return list.map((j: any) => {
    const path = String(j.externalPath ?? '')
    const req = (Array.isArray(j.bulletFields) && j.bulletFields[0]) ? String(j.bulletFields[0]) : path
    const loc = String(j.locationsText ?? '').trim()
    return {
      id: `wd-${c.slug}-${req}`,
      title: String(j.title ?? '').trim(),
      company: c.label || c.slug,
      location: loc,
      url: path ? `${base}/${c.site}${path}` : '',
      postedAt: parseWorkdayPostedOn(String(j.postedOn ?? '')),
      remote: /remote/i.test(loc),
      description: '', // Workday's list view has no description; per-job detail fetch is too costly for the cron
      source: 'workday' as JobSource,
    }
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeGreenhouse(json: any, c: Company): Job[] {
  const list = Array.isArray(json?.jobs) ? json.jobs : []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return list.map((j: any) => ({
    id: `gh-${c.slug}-${j.id}`,
    title: String(j.title ?? '').trim(),
    company: c.label || c.slug,
    location: String(j.location?.name ?? '').trim(),
    url: String(j.absolute_url ?? ''),
    postedAt: j.updated_at || j.first_published || '',
    remote: /remote/i.test(j.location?.name ?? ''),
    description: cap(stripHtml(String(j.content ?? ''))),
    source: 'greenhouse' as JobSource,
  }))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeLever(json: any, c: Company): Job[] {
  const list = Array.isArray(json) ? json : []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return list.map((j: any) => ({
    id: `lv-${c.slug}-${j.id}`,
    title: String(j.text ?? '').trim(),
    company: c.label || c.slug,
    location: String(j.categories?.location ?? '').trim(),
    url: String(j.hostedUrl ?? j.applyUrl ?? ''),
    postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : '',
    remote: /remote/i.test(j.categories?.location ?? '') || (j.workplaceType === 'remote'),
    description: cap(String(j.descriptionPlain ?? stripHtml(String(j.description ?? '')))),
    source: 'lever' as JobSource,
  }))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeAshby(json: any, c: Company): Job[] {
  const list = Array.isArray(json?.jobs) ? json.jobs : []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return list.filter((j: any) => j.isListed !== false).map((j: any) => ({
    id: `ash-${c.slug}-${j.id}`,
    title: String(j.title ?? '').trim(),
    company: c.label || c.slug,
    location: String(j.location ?? j.locationName ?? '').trim(),
    url: String(j.jobUrl ?? j.applyUrl ?? ''),
    postedAt: j.publishedAt || j.updatedAt || '',
    remote: Boolean(j.isRemote),
    description: cap(String(j.descriptionPlain ?? stripHtml(String(j.descriptionHtml ?? '')))),
    source: 'ashby' as JobSource,
  }))
}

export function normalize(json: unknown, c: Company): Job[] {
  if (c.source === 'greenhouse') return normalizeGreenhouse(json, c)
  if (c.source === 'lever') return normalizeLever(json, c)
  if (c.source === 'workday') return normalizeWorkday(json, c)
  return normalizeAshby(json, c)
}

// Workday needs a POST with a JSON body and offset pagination (unlike the GET boards).
// Pull the first two pages (up to 40 recent roles) per tenant to stay bounded.
async function fetchWorkday(c: Company, signal?: AbortSignal): Promise<Job[]> {
  if (!c.host || !c.site) return []
  const url = endpointFor(c)
  const out: Job[] = []
  for (let page = 0; page < 2; page++) {
    const res = await fetch(url, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'TraceOp/1.0 (personal job search)' },
      body: JSON.stringify({ appliedFacets: {}, limit: 20, offset: page * 20, searchText: '' }),
    })
    if (!res.ok) break
    const batch = normalizeWorkday(await res.json(), c)
    out.push(...batch)
    if (batch.length < 20) break
  }
  return out.filter(j => j.title && j.url)
}

async function fetchOne(c: Company, signal?: AbortSignal): Promise<Job[]> {
  try {
    if (c.source === 'workday') return await fetchWorkday(c, signal)
    const res = await fetch(endpointFor(c), { signal, headers: { Accept: 'application/json', 'User-Agent': 'TraceOp/1.0 (personal job search)' } })
    if (!res.ok) return []
    return normalize(await res.json(), c).filter(j => j.title && j.url)
  } catch {
    return []
  }
}

/** Fan out to each followed company, merge, dedupe by url, sort newest first. */
export async function fetchJobs(companies: Company[]): Promise<Job[]> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  try {
    const results = await Promise.all(companies.map(c => fetchOne(c, controller.signal)))
    const seen = new Set<string>()
    const merged: Job[] = []
    for (const job of results.flat()) {
      const key = job.url || job.id
      if (seen.has(key)) continue
      seen.add(key)
      merged.push(job)
    }
    merged.sort((a, b) => (b.postedAt || '').localeCompare(a.postedAt || ''))
    return merged
  } finally {
    clearTimeout(timer)
  }
}
