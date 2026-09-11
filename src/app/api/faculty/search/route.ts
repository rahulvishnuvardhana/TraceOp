import type { FacultyMatch } from '@/lib/types'
import { rateLimit, clientIp } from '@/lib/rateLimit'

export const maxDuration = 20

// Discover Northeastern faculty by research area from OpenAlex — an OPEN, sanctioned
// academic API. We search NEU-affiliated works on the area and aggregate the NEU
// authors. No directory scraping.
const OPENALEX = 'https://api.openalex.org'
const NEU_ID = 'I12912129' // Northeastern University
const MAILTO = 'contact@traceop.app'

interface Acc { name: string; openAlexId: string; worksCount: number; citations: number; sampleTitle: string; topics: Set<string> }

export async function POST(request: Request) {
  const rl = rateLimit(`faculty:${clientIp(request)}`, 30, 5 * 60 * 1000)
  if (!rl.ok) return Response.json({ error: 'Too many searches. Please wait a moment.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } })

  let body: { query?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const query = String(body.query ?? '').trim()
  if (!query) return Response.json({ faculty: [] })

  const url =
    `${OPENALEX}/works?filter=authorships.institutions.id:${NEU_ID}` +
    `&search=${encodeURIComponent(query)}&per-page=50&sort=cited_by_count:desc&mailto=${MAILTO}`

  try {
    const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'TraceOp/1.0 (mailto:contact@traceop.app)' } })
    if (!res.ok) return Response.json({ error: `OpenAlex ${res.status}` }, { status: 502 })
    const data = await res.json()

    const map = new Map<string, Acc>()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const work of (data.results ?? []) as any[]) {
      const title: string = work.title ?? ''
      const workTopics: string[] = (work.topics ?? []).map((t: { display_name?: string }) => t.display_name).filter(Boolean)
      for (const a of work.authorships ?? []) {
        const atNEU = (a.institutions ?? []).some((i: { id?: string }) => (i.id ?? '').includes(NEU_ID))
        if (!atNEU) continue
        const au = a.author ?? {}
        const key: string = au.id ?? au.display_name
        if (!key) continue
        let e = map.get(key)
        if (!e) { e = { name: au.display_name ?? '', openAlexId: au.id ?? '', worksCount: 0, citations: 0, sampleTitle: title, topics: new Set() }; map.set(key, e) }
        e.worksCount++
        e.citations += work.cited_by_count ?? 0
        workTopics.slice(0, 3).forEach(t => e.topics.add(t))
      }
    }

    const faculty: FacultyMatch[] = [...map.values()]
      .map(e => ({ name: e.name, openAlexId: e.openAlexId, worksCount: e.worksCount, citations: e.citations, sampleTitle: e.sampleTitle, topics: [...e.topics].slice(0, 5) }))
      .filter(f => f.name)
      .sort((a, b) => b.worksCount - a.worksCount || b.citations - a.citations)
      .slice(0, 25)

    return Response.json({ faculty, source: 'openalex.org' })
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'Search failed' }, { status: 500 })
  }
}
