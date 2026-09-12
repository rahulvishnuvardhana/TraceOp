import { llmText, llmMessages } from '@/lib/llm'
import { getSessionUser } from '@/lib/supabaseServer'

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
  if (!(await getSessionUser())) return Response.json({ error: 'Please sign in.' }, { status: 401 })
  let body: { fileData: string; fileType: string; apiKey?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: 'AI is not configured on the server yet.' }, { status: 503 })
  }

  try {
    let raw: string
    if (body.fileType === 'application/pdf') {
      // Send the base64 PDF as a file part (Gemini reads PDFs natively).
      raw = (await llmMessages([{ role: 'user', content: [
        { type: 'file', data: body.fileData, mediaType: 'application/pdf' },
        { type: 'text', text: EXTRACT_PROMPT },
      ] }], { maxTokens: 1024 })).trim()
    } else {
      const text = Buffer.from(body.fileData, 'base64').toString('utf-8')
      raw = (await llmText(`Resume content:\n\n${text}\n\n---\n\n${EXTRACT_PROMPT}`, { maxTokens: 1024 })).trim()
    }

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
