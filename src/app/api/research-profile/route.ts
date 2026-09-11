import type { Paper } from '@/lib/types'

export const maxDuration = 20

// OpenAlex is a free, fully open scholarly dataset (no key, no auth, explicitly built for
// programmatic use) — this is the sanctioned alternative to scraping a licensed vendor portal
// like Academic Analytics' Research Discovery Portal.
const OPENALEX_BASE = 'https://api.openalex.org'
const HEADERS = {
  // OpenAlex's "polite pool" — faster & more reliable rate limits when you identify your app
  'User-Agent': 'TraceOp/1.0 (mailto:contact@traceop.app)',
}

interface OpenAlexAuthor {
  id: string
  display_name: string
  works_count: number
  cited_by_count: number
  last_known_institutions?: Array<{ display_name: string }>
  topics?: Array<{ display_name: string }>
}

interface OpenAlexWork {
  display_name: string
  publication_year: number | null
  publication_date: string | null
  doi: string | null
  primary_location?: { landing_page_url?: string | null }
  open_access?: { oa_url?: string | null }
  authorships?: Array<{ author: { display_name: string } }>
  topics?: Array<{ display_name: string }>
}

async function fetchJson<T>(url: string, timeoutMs = 8000): Promise<T | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { headers: HEADERS, signal: ctrl.signal })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function pickBestAuthor(candidates: OpenAlexAuthor[], university: string): { author: OpenAlexAuthor; confidence: 'high' | 'low' } | null {
  if (!candidates.length) return null
  const uniLower = university.toLowerCase()
  const institutionMatch = candidates.find(c =>
    (c.last_known_institutions ?? []).some(i => i.display_name.toLowerCase().includes(uniLower))
  )
  if (institutionMatch) return { author: institutionMatch, confidence: 'high' }
  // No institution match — fall back to the most-published candidate, but flag low confidence
  const byWorks = [...candidates].sort((a, b) => b.works_count - a.works_count)
  return { author: byWorks[0], confidence: 'low' }
}

export async function POST(request: Request) {
  let body: { name?: string; university?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid body' }, { status: 400 })
  }

  const name = body.name?.trim()
  if (!name) {
    return Response.json({ error: 'Professor name is required' }, { status: 400 })
  }
  const university = body.university?.trim() || 'Northeastern University'

  const search = await fetchJson<{ results: OpenAlexAuthor[] }>(
    `${OPENALEX_BASE}/authors?search=${encodeURIComponent(name)}&per-page=5`
  )
  const picked = pickBestAuthor(search?.results ?? [], university)
  if (!picked) {
    return Response.json({ matched: false, error: 'No OpenAlex author record found for this name.' }, { status: 404 })
  }

  const { author, confidence } = picked
  const authorId = author.id.split('/').pop()

  // Sort by recency, not lifetime citation count — a "recent papers" / "current research" feature
  // should reflect what the professor is working on NOW, not their all-time greatest hits
  const works = await fetchJson<{ results: OpenAlexWork[] }>(
    `${OPENALEX_BASE}/works?filter=authorships.author.id:${authorId}&sort=publication_date:desc&per-page=25`
  )
  const rawWorks = works?.results ?? []

  // OpenAlex often double-indexes preprint + published versions of the same title — dedupe by title
  const seenTitles = new Set<string>()
  const papers: Paper[] = []
  const dedupedWorks: OpenAlexWork[] = []
  for (const w of rawWorks) {
    const title = w.display_name?.trim()
    if (!title || seenTitles.has(title.toLowerCase())) continue
    seenTitles.add(title.toLowerCase())
    dedupedWorks.push(w)
    const url = w.doi || w.primary_location?.landing_page_url || w.open_access?.oa_url || ''
    papers.push({ title, url, year: w.publication_year ? String(w.publication_year) : undefined })
    if (papers.length >= 6) break
  }

  // Frequent co-authors across recent works = real, current collaborators
  const coauthorCounts = new Map<string, number>()
  for (const w of dedupedWorks) {
    for (const a of w.authorships ?? []) {
      const coName = a.author?.display_name
      if (!coName || coName === author.display_name) continue
      coauthorCounts.set(coName, (coauthorCounts.get(coName) ?? 0) + 1)
    }
  }
  const collaborators = [...coauthorCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([n]) => n)

  // Derive topics from recent papers, not the lifetime author-level aggregate — the lifetime
  // aggregate gets skewed by one highly-cited outlier collaboration outside the professor's core area
  const topicCounts = new Map<string, number>()
  for (const w of dedupedWorks) {
    for (const t of w.topics ?? []) {
      if (!t.display_name) continue
      topicCounts.set(t.display_name, (topicCounts.get(t.display_name) ?? 0) + 1)
    }
  }
  const topics = topicCounts.size
    ? [...topicCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n]) => n)
    : (author.topics ?? []).slice(0, 6).map(t => t.display_name)

  return Response.json({
    matched: true,
    confidence,
    authorName: author.display_name,
    worksCount: author.works_count,
    citedByCount: author.cited_by_count,
    topics,
    papers,
    collaborators,
    source: 'openalex.org',
  })
}
