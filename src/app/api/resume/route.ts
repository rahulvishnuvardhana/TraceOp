import Anthropic from '@anthropic-ai/sdk'

const EXTRACT_PROMPT = `Extract profile information from this resume. Return ONLY a valid JSON object with these exact fields. Use null for any field you cannot confidently extract — do NOT guess, invent, or infer values.

{
  "name": "Full name from resume header, or null",
  "program": "Degree + university, e.g. MS Computer Science, Northeastern University — or null",
  "skills": "Technical skills only (languages, frameworks, tools) as comma-separated list — or null",
  "researchInterests": "Research interests, focus areas, or thesis topic — or null",
  "coursework": "Relevant courses listed on resume — or null",
  "githubUrl": "GitHub URL if explicitly present — or null",
  "resumeHighlights": "3-5 concise bullet points of strongest projects, research, and experience — or null"
}

Rules:
- Only extract what is explicitly written. Never invent or assume.
- resumeHighlights: write as bullet lines starting with •
- skills: technical only — no soft skills, no "Microsoft Office"
- Return raw JSON only. No markdown code fences, no explanation.`

export async function POST(request: Request) {
  let body: { fileData: string; fileType: string; apiKey?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const apiKey = body.apiKey?.trim() || process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return Response.json(
      { error: 'No API key. Add your Anthropic key in Profile first.' },
      { status: 401 },
    )
  }

  const anthropic = new Anthropic({ apiKey })

  try {
    let messageContent: Anthropic.Messages.MessageParam['content']

    if (body.fileType === 'application/pdf') {
      // Send as a base64-encoded PDF document
      messageContent = [
        {
          type: 'document' as const,
          source: {
            type: 'base64' as const,
            media_type: 'application/pdf' as const,
            data: body.fileData,
          },
        },
        { type: 'text' as const, text: EXTRACT_PROMPT },
      ]
    } else {
      // Plain text resume — decode from base64 and send as text
      const text = Buffer.from(body.fileData, 'base64').toString('utf-8')
      messageContent = `Resume content:\n\n${text}\n\n---\n\n${EXTRACT_PROMPT}`
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{ role: 'user', content: messageContent }],
    })

    const raw = response.content[0].type === 'text' ? response.content[0].text.trim() : ''

    // Strip markdown fences if present
    const jsonStr = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()

    try {
      const extracted = JSON.parse(jsonStr)
      return Response.json({ extracted })
    } catch {
      // Try to pull JSON object out of surrounding text
      const match = jsonStr.match(/\{[\s\S]*\}/)
      if (match) {
        const extracted = JSON.parse(match[0])
        return Response.json({ extracted })
      }
      return Response.json({ error: 'Could not parse AI response as JSON' }, { status: 500 })
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'AI request failed'
    return Response.json({ error: msg }, { status: 500 })
  }
}
