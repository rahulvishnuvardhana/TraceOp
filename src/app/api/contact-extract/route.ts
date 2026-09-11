import Anthropic from '@anthropic-ai/sdk'
import type { Paper } from '@/lib/types'

export const maxDuration = 30

// Highest-capability Claude model — used for scraping/extraction and verification accuracy
const SCRAPE_MODEL = 'claude-opus-4-8'

/* ── URL fetching helpers — powered by Firecrawl (handles JS-rendered pages, anti-bot, clean markdown) ── */

function isUrl(s: string): boolean {
  return /^https?:\/\//i.test(s)
}

interface FirecrawlResult {
  markdown: string
  links: string[]
}

async function firecrawlScrape(url: string, firecrawlKey: string, timeoutMs = 12000): Promise<FirecrawlResult | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${firecrawlKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url, formats: ['markdown', 'links'] }),
      signal: ctrl.signal,
    })
    if (!res.ok) return null
    const json = await res.json()
    if (!json.success || !json.data?.markdown) return null
    return { markdown: json.data.markdown as string, links: (json.data.links as string[]) ?? [] }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

// Firecrawl's markdown already inlines links as [label](url) — Claude parses this natively,
// so we only need to pick which linked pages are worth following, not re-attach anchor text.
function pickLinksToFollow(links: string[], baseUrl: string): string[] {
  const base = new URL(baseUrl)
  const seen = new Set<string>([base.href])
  const priority: string[] = []
  const secondary: string[] = []

  for (const href of links) {
    if (!href || href.startsWith('mailto:') || href.startsWith('javascript:')) continue
    let url: URL
    try { url = new URL(href, baseUrl) } catch { continue }
    if (seen.has(url.href)) continue
    seen.add(url.href)

    const h = url.hostname
    const path = url.pathname.toLowerCase()

    // Known academic profile sites — always follow
    if (
      h.includes('linkedin.com') || h.includes('github.com') ||
      h.includes('scholar.google') || h.includes('researchgate.net') ||
      h.includes('semanticscholar.org') || h.includes('orcid.org') ||
      h.includes('academia.edu')
    ) {
      priority.push(url.href)
      continue
    }

    // Same domain — follow if path looks relevant
    if (h === base.hostname || h.endsWith('.' + base.hostname)) {
      if (/publication|paper|research|lab|group|project|cv|vitae|bio|people|member|team|work|talk|thesis/.test(path)) {
        secondary.push(url.href)
      }
    }
  }
  return [...priority, ...secondary]
}

async function buildTextFromUrl(url: string, firecrawlKey: string): Promise<{ text: string; pagesRead: number }> {
  const primary = await firecrawlScrape(url, firecrawlKey, 15000)
  if (!primary) return { text: '', pagesRead: 0 }

  const linksToFollow = pickLinksToFollow(primary.links, url).slice(0, 4)
  const linked = await Promise.all(linksToFollow.map(l => firecrawlScrape(l, firecrawlKey, 8000)))
  const linkedTexts = linked.filter((r): r is FirecrawlResult => !!r).map(r => r.markdown)

  const combined = [primary.markdown, ...linkedTexts].join('\n\n---\n\n').slice(0, 14000)
  return { text: combined, pagesRead: 1 + linkedTexts.length }
}

/* ── Step 1: Extract contact fields from pasted text ── */
const EXTRACT_PROMPT = `You are a research assistant extracting professor intelligence from faculty/lab webpage text. Return ONLY a valid JSON object. Use null for any field not found — never guess or invent facts.

{
  "name": "Professor full name — strip titles like Dr., Prof., Professor, Associate, Assistant. First + last only. Or null.",
  "dept": "Department abbreviation like ECE, CS, MIE, BME — or full name if no abbreviation. Or null.",
  "area": "Research interests as a short phrase under 100 chars (specific keywords). Or null.",
  "email": "Email address if explicitly present in the text. Or null.",
  "githubUrl": "Full GitHub URL (https://github.com/username) if mentioned anywhere. Or null.",
  "linkedinUrl": "Full LinkedIn URL (https://linkedin.com/in/...) if mentioned anywhere. Or null.",
  "googleScholar": "Full Google Scholar profile URL if mentioned anywhere. Or null.",
  "facultyPage": "Official university faculty/profile page URL if mentioned. Or null.",
  "labName": "Name of their research lab or group (e.g. 'Distributed Intelligence Lab'). Or null.",
  "labWebsite": "Lab or group website URL if mentioned. Or null.",
  "researchSummary": "A precise 3-4 sentence summary of their research focus, main themes, and application domains. Write from the text — do NOT invent. Or null.",
  "recentPapers": [{ "title": "Paper or project title, no year", "url": "The URL from the markdown link — [title](url) — if the title/link is a markdown hyperlink in the source text, else null", "year": "Year if visible, else null" }],
  "isHiring": "Are they actively seeking RA/TA students? Return exactly one of: 'yes' | 'maybe' | 'no' | 'unknown'. Look for phrases like 'looking for students', 'positions available', 'not taking students', etc.",
  "hiringNote": "Exact quote or paraphrase about their hiring status (max 120 chars). Or null.",
  "university": "University/institution name. Or null.",
  "keywords": "5-10 technical keywords from their research (comma-separated) to identify their GitHub repos. Or null."
}

Rules:
- name: No titles, honorifics, or roles — just the human name
- researchSummary: synthesize from the text; do NOT fabricate
- recentPapers: up to 5 entries, only titles actually mentioned in the text. Only set "url" if that title appears as a markdown link [title](url) in the source text — never guess or construct a URL. Return [] if none found.
- isHiring: default to 'unknown' unless the text gives a clear signal
- Return raw JSON only, no markdown fences.`

/* ── Step 2: Verify a GitHub candidate against professor data ── */
const VERIFY_PROMPT = (prof: ProfInfo, candidate: GitHubCandidate) => `
You are verifying whether this GitHub profile belongs to the professor described below.

PROFESSOR:
- Name: ${prof.name}
- University: ${prof.university ?? 'Northeastern University'}
- Department: ${prof.dept ?? 'unknown'}
- Research area: ${prof.area ?? 'unknown'}
- Research keywords: ${prof.keywords ?? 'none'}

GITHUB PROFILE:
- Username: ${candidate.login}
- Display name: ${candidate.displayName || 'not set'}
- Bio: ${candidate.bio || 'not set'}
- Company/Org: ${candidate.company || 'not set'}
- Website/blog: ${candidate.blog || 'not set'}
- Location: ${candidate.location || 'not set'}
- Top repositories:
${candidate.repos.map(r => `  · ${r.name}: ${r.description || 'no description'}${r.topics?.length ? ` [${r.topics.join(', ')}]` : ''}`).join('\n')}

Does this GitHub profile belong to this professor? Consider:
1. Does the display name or bio resemble the professor's name?
2. Does the company/org mention Northeastern, NEU, university, or their lab?
3. Do their repos match their research area and keywords?
4. Even 2-3 strong signals (name + research match, or NEU + keyword match) is enough.

Return ONLY this JSON:
{
  "match": true or false,
  "confidence": "high" | "medium" | "low",
  "reason": "one sentence explaining the decision"
}
`

interface ProfInfo {
  name: string
  university: string | null
  dept: string | null
  area: string | null
  keywords: string | null
}

interface GitHubCandidate {
  login: string
  html_url: string
  displayName: string
  bio: string
  company: string
  blog: string
  location: string
  repos: Array<{ name: string; description: string; topics?: string[] }>
}

const GH_HEADERS = {
  'Accept': 'application/vnd.github+json',
  'User-Agent': 'TraceOp/1.0',
}

async function fetchWithTimeout(url: string, ms = 4000): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { headers: GH_HEADERS, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function searchGitHubCandidates(name: string): Promise<GitHubCandidate[]> {
  try {
    const res = await fetchWithTimeout(
      `https://api.github.com/search/users?q=${encodeURIComponent(name)}+type:user&per_page=5`
    )
    if (!res.ok) return []
    const data = await res.json()
    const items: Array<{ login: string; html_url: string }> = data.items ?? []

    const candidates = await Promise.all(
      items.slice(0, 4).map(async item => {
        try {
          const [profRes, repoRes] = await Promise.all([
            fetchWithTimeout(`https://api.github.com/users/${item.login}`),
            fetchWithTimeout(`https://api.github.com/users/${item.login}/repos?sort=updated&per_page=8`),
          ])
          if (!profRes.ok) return null
          const p = await profRes.json()
          const repos = repoRes.ok ? await repoRes.json() : []

          return {
            login: item.login,
            html_url: item.html_url,
            displayName: p.name ?? '',
            bio: p.bio ?? '',
            company: p.company ?? '',
            blog: p.blog ?? '',
            location: p.location ?? '',
            repos: repos.slice(0, 8).map((r: { name: string; description: string; topics?: string[] }) => ({
              name: r.name,
              description: r.description ?? '',
              topics: r.topics ?? [],
            })),
          } as GitHubCandidate
        } catch {
          return null
        }
      })
    )

    return candidates.filter((c): c is GitHubCandidate => c !== null)
  } catch {
    return []
  }
}

async function verifyCandidate(
  anthropic: Anthropic,
  prof: ProfInfo,
  candidate: GitHubCandidate
): Promise<{ match: boolean; confidence: string }> {
  try {
    const res = await anthropic.messages.create({
      model: SCRAPE_MODEL,
      max_tokens: 128,
      messages: [{ role: 'user', content: VERIFY_PROMPT(prof, candidate) }],
    })
    const raw = res.content[0].type === 'text' ? res.content[0].text.trim() : ''
    const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
    try {
      const parsed = JSON.parse(jsonStr)
      return { match: !!parsed.match, confidence: parsed.confidence ?? 'low' }
    } catch {
      const match = jsonStr.match(/\{[\s\S]*\}/)
      if (match) {
        const parsed = JSON.parse(match[0])
        return { match: !!parsed.match, confidence: parsed.confidence ?? 'low' }
      }
      return { match: false, confidence: 'low' }
    }
  } catch {
    return { match: false, confidence: 'low' }
  }
}

async function findVerifiedGitHub(
  anthropic: Anthropic,
  prof: ProfInfo
): Promise<string | null> {
  const candidates = await searchGitHubCandidates(prof.name)
  if (!candidates.length) return null

  // Verify candidates in parallel — accept first high/medium confidence match
  const results = await Promise.all(
    candidates.map(async c => {
      const verdict = await verifyCandidate(anthropic, prof, c)
      return { url: c.html_url, ...verdict }
    })
  )

  const high = results.find(r => r.match && r.confidence === 'high')
  if (high) return high.url

  const medium = results.find(r => r.match && r.confidence === 'medium')
  if (medium) return medium.url

  return null
}

export async function POST(request: Request) {
  let body: { text?: string; url?: string; apiKey?: string; firecrawlApiKey?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid body' }, { status: 400 })
  }

  const apiKey = body.apiKey?.trim() || process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return Response.json({ error: 'No API key' }, { status: 401 })
  }

  // Resolve input: explicit url param, or text that looks like a URL, or plain text
  let inputText = body.text?.trim() ?? ''
  let pagesRead = 0
  const targetUrl = body.url?.trim() || (isUrl(inputText) ? inputText : null)

  if (targetUrl) {
    // Falls back to a shared default key so Smart Paste's scraping step works with no setup —
    // the free version of TraceOp shouldn't require visitors to bring their own Firecrawl key
    const firecrawlKey = body.firecrawlApiKey?.trim() || process.env.FIRECRAWL_API_KEY
    if (!firecrawlKey) {
      return Response.json({ error: 'Scraping is temporarily unavailable — no Firecrawl key configured.' }, { status: 503 })
    }
    const result = await buildTextFromUrl(targetUrl, firecrawlKey)
    if (!result.text) {
      return Response.json({ error: 'Could not fetch that page — make sure it is a public URL and try again.' }, { status: 422 })
    }
    inputText = result.text
    pagesRead = result.pagesRead
  }

  if (!inputText) {
    return Response.json({ error: 'No text or URL provided' }, { status: 400 })
  }

  const anthropic = new Anthropic({ apiKey })

  // Step 1: Extract contact fields from text
  let extracted: Record<string, unknown>
  try {
    const res = await anthropic.messages.create({
      model: SCRAPE_MODEL,
      max_tokens: 1800,
      messages: [{
        role: 'user',
        content: `${EXTRACT_PROMPT}\n\nText:\n${inputText.slice(0, 10000)}`,
      }],
    })
    const raw = res.content[0].type === 'text' ? res.content[0].text.trim() : ''
    const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
    try {
      extracted = JSON.parse(jsonStr)
    } catch {
      const match = jsonStr.match(/\{[\s\S]*\}/)
      extracted = match ? JSON.parse(match[0]) : {}
    }
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }

  // Sanitize recentPapers into a well-formed Paper[] regardless of what the model returned
  extracted.recentPapers = (Array.isArray(extracted.recentPapers) ? extracted.recentPapers : [])
    .filter((p): p is Paper => !!p && typeof p === 'object' && typeof (p as Paper).title === 'string')
    .slice(0, 5)
    .map((p: Paper) => ({ title: p.title, url: typeof p.url === 'string' ? p.url : '', year: p.year || undefined }))

  // The page the user pasted IS the faculty page — don't let the model guess at some other
  // link on the page (e.g. an Academic Analytics profile, a department directory, etc.)
  if (targetUrl) {
    extracted.facultyPage = targetUrl
  }

  // Reject hallucinated Google Scholar links — only accept a real profile URL
  // (the bare homepage or a search page is a common hallucination when the text just says "Google Scholar")
  if (typeof extracted.googleScholar === 'string' && !/scholar\.google\.[a-z.]+\/citations\?[^\s)]*\buser=/i.test(extracted.googleScholar)) {
    extracted.googleScholar = null
  }

  // Step 2: If GitHub not in text, search + cross-verify
  if (!extracted.githubUrl && extracted.name) {
    const prof: ProfInfo = {
      name: extracted.name as string,
      university: (extracted.university as string) ?? 'Northeastern University',
      dept: (extracted.dept as string) ?? null,
      area: (extracted.area as string) ?? null,
      keywords: (extracted.keywords as string) ?? null,
    }
    extracted.githubUrl = await findVerifiedGitHub(anthropic, prof)
  }

  return Response.json({ extracted, pagesRead })
}
