import Anthropic from '@anthropic-ai/sdk'

const EXTRACT_PROMPT = `Extract every section from this resume and return ONLY a valid JSON object with these exact keys. Never invent or infer — use empty string "" for anything not present.

{
  "personal": {
    "name": "full name",
    "email": "email address",
    "phone": "phone number",
    "location": "city, state or country",
    "linkedin": "full linkedin URL or username",
    "github": "full github URL or username"
  },
  "summary": "professional summary or objective as written (2-3 sentences)",
  "education": "Each degree on its own block:\nINSTITUTION | Degree | Start – End\nLocation | GPA: X.X (if present)\n- Relevant coursework or achievement\n\n(blank line between degrees)",
  "experience": "Each role on its own block:\nCOMPANY | Role | Location | Start – End\n- Bullet point achievement 1\n- Bullet point achievement 2\n\n(blank line between roles)",
  "projects": "Each project on its own block:\nPROJECT NAME | Tech Stack | Year or date range\n- Description bullet\n\n(blank line between projects)",
  "skills": "Organized by category: Languages: x, y, z | Frameworks: a, b | Tools: c, d | etc.",
  "additional": "Any remaining sections verbatim: certifications, publications, awards, languages, volunteer work"
}

Return raw JSON only. No markdown fences. No explanation outside the JSON.`

function buildGeneratePrompt(sections: Record<string, any>, format: string): string {
  const p = sections.personal ?? {}
  const isModern = format === 'modern'

  const contact = [p.email, p.phone, p.location, p.linkedin, p.github].filter(Boolean).join(' | ')

  return `Generate a complete, professional, print-ready HTML resume.

STYLE: ${isModern
  ? 'Modern clean. Font: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, sans-serif. Section heading color: #7C3AED. Use subtle left border accent (3px solid #7C3AED) on section headers. Clean dividers.'
  : 'ATS Professional. Font: Georgia, "Times New Roman", serif. Black and white only — no colors. Section headers in ALL CAPS with a thin 1px solid black bottom border. Traditional layout.'}

--- CONTENT ---
Name: ${p.name || ''}
Contact: ${contact}

PROFESSIONAL SUMMARY:
${sections.summary || ''}

EDUCATION:
${sections.education || ''}

EXPERIENCE:
${sections.experience || ''}

PROJECTS:
${sections.projects || ''}

SKILLS:
${sections.skills || ''}

ADDITIONAL:
${sections.additional || ''}
--- END CONTENT ---

HTML Requirements:
1. Complete document: <!DOCTYPE html> through </html>
2. All CSS in an embedded <style> tag
3. @media print { body { margin: 0; -webkit-print-color-adjust: exact; } .no-print { display: none; } }
4. Page width: max-width 760px, centered, padding: 40px 48px (simulates 0.75in margins)
5. Name (h1) large and prominent at top, contact line below in smaller text
6. Each section: h2 heading, then structured content
7. Parse "COMPANY | Role | Location | Dates" pattern → div with company+role bolded, dates right-aligned
8. Lines starting with "- " → convert to <ul><li> list items
9. Blank lines between entries → visual separation
10. Font size: name 22-24px, headings 13-14px, body 11-12px
11. Line height 1.5, compact but readable
12. Return ONLY the HTML. Start with <!DOCTYPE html>`
}

export async function POST(request: Request) {
  let body: Record<string, any>
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const apiKey = (body.apiKey as string)?.trim() || process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return Response.json({ error: 'API key required — add it in your Profile.' }, { status: 401 })
  }

  const anthropic = new Anthropic({ apiKey })

  // ── ACTION: extract ──────────────────────────────────────────
  if (body.action === 'extract') {
    const { fileData, fileType } = body
    if (!fileData) return Response.json({ error: 'No file data provided' }, { status: 400 })

    const isPdf = (fileType as string)?.includes('pdf')

    let msgContent: Anthropic.Messages.MessageParam['content']
    if (isPdf) {
      msgContent = [
        {
          type: 'document' as const,
          source: {
            type: 'base64' as const,
            media_type: 'application/pdf' as const,
            data: fileData as string,
          },
        },
        { type: 'text' as const, text: EXTRACT_PROMPT },
      ]
    } else {
      const text = Buffer.from(fileData as string, 'base64').toString('utf-8')
      msgContent = `Resume:\n\n${text}\n\n---\n\n${EXTRACT_PROMPT}`
    }

    try {
      const res = await anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 4000,
        messages: [{ role: 'user', content: msgContent }],
      })

      const raw = res.content[0].type === 'text' ? res.content[0].text.trim() : ''
      const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
      const match = cleaned.match(/\{[\s\S]*\}/)
      if (!match) return Response.json({ error: 'Could not extract sections from the resume.' }, { status: 422 })

      const sections = JSON.parse(match[0])
      return Response.json({ sections })
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Extraction failed'
      return Response.json({ error: msg }, { status: 500 })
    }
  }

  // ── ACTION: generate ─────────────────────────────────────────
  if (body.action === 'generate') {
    const { sections, format } = body
    if (!sections) return Response.json({ error: 'No sections provided' }, { status: 400 })

    try {
      const res = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 6000,
        system: 'You are an expert resume designer. Generate clean, professional, print-ready HTML resumes. Return only the HTML document — no explanations, no markdown.',
        messages: [{ role: 'user', content: buildGeneratePrompt(sections, format ?? 'professional') }],
      })

      const html = res.content[0].type === 'text' ? res.content[0].text.trim() : ''
      if (!html.toLowerCase().includes('<html')) {
        return Response.json({ error: 'Resume generation failed — try again.' }, { status: 422 })
      }

      return Response.json({ html })
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Generation failed'
      return Response.json({ error: msg }, { status: 500 })
    }
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 })
}
