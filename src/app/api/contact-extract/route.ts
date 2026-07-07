import Anthropic from '@anthropic-ai/sdk'

const PROMPT = `Extract professor/researcher contact info from this web text. Return ONLY a JSON object. Use null for any field not found — never guess or invent.

{
  "name": "Professor full name, or null",
  "dept": "Department short name like ECE, CS, MIE, BME, etc. — or null",
  "area": "Research area / interests as a short phrase under 80 chars — or null",
  "email": "Email address if explicitly present — or null"
}

Rules:
- name: strip titles like "Prof.", "Dr.", "Professor" — keep first + last name only
- dept: prefer abbreviations over full names
- area: pick the most specific 2-4 keywords from their research description
- email: only include if literally present in the text
- Return raw JSON only, no markdown, no explanation`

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
      model: 'claude-haiku-4-5-20251001', // fast + cheap for simple extraction
      max_tokens: 256,
      messages: [{
        role: 'user',
        content: `${PROMPT}\n\nText:\n${body.text.slice(0, 4000)}`,
      }],
    })

    const raw = response.content[0].type === 'text' ? response.content[0].text.trim() : ''
    const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()

    try {
      const extracted = JSON.parse(jsonStr)
      return Response.json({ extracted })
    } catch {
      const match = jsonStr.match(/\{[\s\S]*\}/)
      if (match) return Response.json({ extracted: JSON.parse(match[0]) })
      return Response.json({ error: 'Could not parse AI response' }, { status: 500 })
    }
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }
}
