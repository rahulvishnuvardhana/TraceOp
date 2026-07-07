import Anthropic from '@anthropic-ai/sdk'

const EXTRACT_PROMPT = `Extract professor/researcher contact info from this faculty/lab webpage text. Return ONLY a JSON object. Use null for any field not found — never guess or invent.

{
  "name": "Professor full name (strip titles like Dr., Prof., Professor — keep first + last only), or null",
  "dept": "Department abbreviation like ECE, CS, MIE, BME, CSSH — or full name if no abbreviation found, or null",
  "area": "Research interests as a short phrase under 80 chars (most specific 2-4 keywords), or null",
  "email": "Email address if explicitly present, or null",
  "githubUrl": "Full GitHub profile URL (https://github.com/username) if found anywhere in the text, or null",
  "university": "University name if present, or null",
  "labUrl": "Lab or personal website URL if present, or null"
}

Rules:
- name: Do NOT include "Dr.", "Prof.", "Professor", "Associate", "Assistant" — just the full name
- dept: Prefer short abbreviations (ECE over Electrical and Computer Engineering)
- area: Summarize research focus in plain keywords, e.g. "NLP, graph neural networks, clinical AI"
- email: Only if literally written as an email address in the text
- githubUrl: Look for github.com/username anywhere in the text, bios, links sections
- Return raw JSON only. No markdown, no explanation.`

async function findGitHubProfile(name: string, area: string | null): Promise<string | null> {
  try {
    const query = encodeURIComponent(name)
    const res = await fetch(
      `https://api.github.com/search/users?q=${query}+type:user&per_page=5`,
      {
        headers: {
          'Accept': 'application/vnd.github+json',
          'User-Agent': 'VelEye-TA-Tracker/1.0',
        },
      }
    )
    if (!res.ok) return null

    const data = await res.json()
    const items: Array<{ login: string; html_url: string; score: number }> = data.items ?? []
    if (!items.length) return null

    // Fetch the top 3 user profiles and look for research/academic signals
    const profiles = await Promise.all(
      items.slice(0, 3).map(async item => {
        try {
          const pr = await fetch(`https://api.github.com/users/${item.login}`, {
            headers: {
              'Accept': 'application/vnd.github+json',
              'User-Agent': 'VelEye-TA-Tracker/1.0',
            },
          })
          if (!pr.ok) return null
          const profile = await pr.json()
          return {
            url: item.html_url,
            login: item.login,
            displayName: profile.name ?? '',
            bio: profile.bio ?? '',
            company: profile.company ?? '',
            blog: profile.blog ?? '',
          }
        } catch {
          return null
        }
      })
    )

    const nameParts = name.toLowerCase().split(/\s+/)
    const areaKeywords = area ? area.toLowerCase().split(/[\s,]+/) : []

    for (const p of profiles) {
      if (!p) continue
      const combined = `${p.displayName} ${p.bio} ${p.company} ${p.blog}`.toLowerCase()

      // Name match: both first and last name appear somewhere
      const nameMatch = nameParts.filter(n => n.length > 2 && combined.includes(n)).length >= 2

      if (nameMatch) return p.url

      // Looser: login contains a name part
      const loginMatch = nameParts.some(n => n.length > 3 && p.login.toLowerCase().includes(n))
      if (loginMatch && combined.length > 10) return p.url
    }

    return null
  } catch {
    return null
  }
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

  try {
    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      messages: [{
        role: 'user',
        content: `${EXTRACT_PROMPT}\n\nText:\n${body.text.slice(0, 6000)}`,
      }],
    })

    const raw = response.content[0].type === 'text' ? response.content[0].text.trim() : ''
    const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()

    let extracted: Record<string, string | null>
    try {
      extracted = JSON.parse(jsonStr)
    } catch {
      const match = jsonStr.match(/\{[\s\S]*\}/)
      if (match) {
        extracted = JSON.parse(match[0])
      } else {
        return Response.json({ error: 'Could not parse AI response' }, { status: 500 })
      }
    }

    // If no GitHub found in the text, search GitHub API by name
    if (!extracted.githubUrl && extracted.name) {
      const found = await findGitHubProfile(extracted.name, extracted.area ?? null)
      if (found) extracted.githubUrl = found
    }

    return Response.json({ extracted })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }
}
