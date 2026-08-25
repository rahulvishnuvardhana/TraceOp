import Anthropic from '@anthropic-ai/sdk'

export const maxDuration = 30

const MODEL = 'claude-sonnet-5'

const EXTRACT_PROMPT = `Extract this job posting into strict JSON. Use ONLY information present in the text. If a field is not stated, use an empty string — do NOT guess, infer, or invent anything (especially never invent a hiring manager's name).

Return ONLY this JSON object, no prose and no code fences:
{
  "title": "",
  "company": "",
  "location": "",
  "requiredSkills": "comma-separated skills/qualifications explicitly listed in the posting",
  "responsibilities": "the key responsibilities as short newline-separated points",
  "hiringManager": "name and/or title ONLY if explicitly named in the text, otherwise empty"
}

Job posting text:
`

function parseJson(raw: string): Record<string, string> | null {
  const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const m = cleaned.match(/\{[\s\S]*\}/)
    if (m) { try { return JSON.parse(m[0]) } catch { return null } }
    return null
  }
}

export async function POST(request: Request) {
  let body: { text?: string; url?: string; apiKey?: string; firecrawlApiKey?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const apiKey = body.apiKey?.trim() || process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return Response.json({ error: 'No Anthropic API key. Add one in your Profile.' }, { status: 401 })
  }

  let text = (body.text ?? '').trim()
  const url = (body.url ?? '').trim()

  // We never scrape LinkedIn — the user pastes those in.
  if (url && /linkedin\.com/i.test(url)) {
    return Response.json(
      { error: "LinkedIn can't be fetched automatically — please paste the job description text instead." },
      { status: 422 },
    )
  }

  // Optional: fetch a non-LinkedIn posting (e.g., a company careers page) via Firecrawl.
  let pagesRead = 0
  if (!text && url) {
    const firecrawlKey = body.firecrawlApiKey?.trim() || process.env.FIRECRAWL_API_KEY
    if (!firecrawlKey) {
      return Response.json({ error: 'Paste the job description text (no Firecrawl key configured to fetch the URL).' }, { status: 422 })
    }
    try {
      const fc = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${firecrawlKey}` },
        body: JSON.stringify({ url, formats: ['markdown'], onlyMainContent: true }),
      })
      const fcJson = await fc.json()
      text = (fcJson?.data?.markdown ?? '').slice(0, 14000)
      if (text) pagesRead = 1
    } catch {
      return Response.json({ error: 'Could not fetch that URL — please paste the job description text instead.' }, { status: 502 })
    }
  }

  if (!text) {
    return Response.json({ error: 'Paste the job description (or a non-LinkedIn posting URL).' }, { status: 400 })
  }

  try {
    const anthropic = new Anthropic({ apiKey })
    const res = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1500,
      messages: [{ role: 'user', content: EXTRACT_PROMPT + text.slice(0, 12000) }],
    })
    const rawText = res.content[0].type === 'text' ? res.content[0].text : ''
    const parsed = parseJson(rawText)
    if (!parsed) {
      return Response.json({ error: 'Could not extract the job details. Try pasting cleaner text.' }, { status: 422 })
    }
    const extracted = {
      title: String(parsed.title ?? ''),
      company: String(parsed.company ?? ''),
      location: String(parsed.location ?? ''),
      requiredSkills: String(parsed.requiredSkills ?? ''),
      responsibilities: String(parsed.responsibilities ?? ''),
      hiringManager: String(parsed.hiringManager ?? ''),
      jobDescription: text.slice(0, 12000),
      url,
    }
    return Response.json({ extracted, pagesRead })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Extraction failed'
    return Response.json({ error: msg }, { status: 500 })
  }
}
