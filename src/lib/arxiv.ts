// arXiv ingest helpers (server-side). Sanctioned, public data only — the arXiv
// API for metadata and ar5iv (arXiv's clean HTML rendering) for full text.

export type ArxivMeta = {
  id: string
  title: string
  authors: string[]
  abstract: string
  published: string
  categories: string[]
  absUrl: string
  pdfUrl: string
}

/** Pull an arXiv id (e.g. 2401.12345, 2401.12345v2, or old cs/0301001) from a URL or raw string. */
export function parseArxivId(input: string): string | null {
  const s = (input || '').trim()
  let m = s.match(/(\d{4}\.\d{4,5})(v\d+)?/)
  if (m) return m[1] + (m[2] || '')
  m = s.match(/([a-z-]+(?:\.[A-Z]{2})?\/\d{7})(v\d+)?/i)
  if (m) return m[1] + (m[2] || '')
  return null
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
}
function pick(xml: string, tag: string): string {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))
  return m ? decode(m[1].replace(/\s+/g, ' ').trim()) : ''
}

/** Fetch title/abstract/authors/date/categories from the arXiv Atom API.
 * arXiv rate-limits bursts (~1 request / 3s) and can return an empty feed, so
 * retry a few times with backoff before giving up. */
export async function fetchArxivMeta(id: string): Promise<ArxivMeta | null> {
  const url = `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(id)}&max_results=1`
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/atom+xml' } })
      if (res.ok) {
        const xml = await res.text()
        const entry = xml.match(/<entry>([\s\S]*?)<\/entry>/)?.[1]
        const title = entry ? pick(entry, 'title') : ''
        // A real hit has an <entry> with a title; an empty/throttled feed does not.
        if (entry && title) {
          const cleanId = id.replace(/v\d+$/, '')
          return {
            id,
            title,
            abstract: pick(entry, 'summary'),
            published: pick(entry, 'published').slice(0, 10),
            authors: [...entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)].map(m => decode(m[1].trim())),
            categories: [...entry.matchAll(/<category[^>]*term="([^"]+)"/g)].map(m => m[1]),
            absUrl: `https://arxiv.org/abs/${cleanId}`,
            pdfUrl: `https://arxiv.org/pdf/${cleanId}`,
          }
        }
      }
    } catch { /* fall through to backoff + retry */ }
    if (attempt < 2) await new Promise(r => setTimeout(r, 1500 * (attempt + 1)))
  }
  return null
}

/** Best-effort full text via Firecrawl. Tries arXiv's native HTML first (available
 * for most recent papers), then ar5iv (better for older papers). The length gate
 * skips ar5iv/HTML conversion-error stubs. Returns '' if neither yields enough
 * text, so the caller can fall back to the abstract. */
export async function fetchArxivFullText(id: string, firecrawlKey: string): Promise<string> {
  const cleanId = id.replace(/v\d+$/, '')
  const sources = [
    `https://arxiv.org/html/${cleanId}`,
    `https://ar5iv.org/abs/${cleanId}`,
  ]
  for (const url of sources) {
    try {
      const fc = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${firecrawlKey}` },
        body: JSON.stringify({ url, formats: ['markdown'], onlyMainContent: true }),
      })
      if (!fc.ok) continue
      const j = await fc.json()
      const md = String(j?.data?.markdown ?? '')
      if (md.length >= 1500) return md.slice(0, 90000)
    } catch { /* try next source */ }
  }
  return ''
}
