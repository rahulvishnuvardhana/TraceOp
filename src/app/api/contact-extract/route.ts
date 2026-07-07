import Anthropic from '@anthropic-ai/sdk'

/* ── Step 1: Extract contact fields from pasted text ── */
const EXTRACT_PROMPT = `Extract professor/researcher contact info from this faculty/lab webpage text. Return ONLY a JSON object. Use null for any field not found — never guess or invent.

{
  "name": "Professor full name — strip titles like Dr., Prof., Professor, Associate, Assistant. Keep first + last only. Or null.",
  "dept": "Department abbreviation like ECE, CS, MIE, BME — or full name if no abbreviation. Or null.",
  "area": "Research interests as a short phrase under 100 chars (specific keywords). Or null.",
  "email": "Email address if explicitly present. Or null.",
  "githubUrl": "Full GitHub URL (https://github.com/username) if mentioned anywhere in the text. Or null.",
  "university": "University/institution name. Or null.",
  "keywords": "5-10 technical keywords from their research (comma-separated) to help identify their GitHub repos. Or null."
}

Rules:
- name: No titles, honorifics, or roles — just the human name
- keywords: pull from paper titles, project names, lab focus, course topics — specific technical terms work best
- githubUrl: scan entire text for github.com links
- Return raw JSON only, no markdown.`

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
  'User-Agent': 'VelEye-TA-Tracker/1.0',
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
      model: 'claude-haiku-4-5-20251001',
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
  let body: { text: string; apiKey?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid body' }, { status: 400 })
  }

  if (!body.text?.trim()) {
    return Response.json({ error: 'No text provided' }, { status: 400 })
  }

  const apiKey = body.apiKey?.trim() || process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return Response.json({ error: 'No API key' }, { status: 401 })
  }

  const anthropic = new Anthropic({ apiKey })

  // Step 1: Extract contact fields from pasted text
  let extracted: Record<string, string | null>
  try {
    const res = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      messages: [{
        role: 'user',
        content: `${EXTRACT_PROMPT}\n\nText:\n${body.text.slice(0, 6000)}`,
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

  // Step 2: If GitHub not in text, search + cross-verify
  if (!extracted.githubUrl && extracted.name) {
    const prof: ProfInfo = {
      name: extracted.name,
      university: extracted.university ?? 'Northeastern University',
      dept: extracted.dept ?? null,
      area: extracted.area ?? null,
      keywords: extracted.keywords ?? null,
    }
    extracted.githubUrl = await findVerifiedGitHub(anthropic, prof)
  }

  return Response.json({ extracted })
}
