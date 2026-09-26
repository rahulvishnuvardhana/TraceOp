import { llmText, llmMessages } from '@/lib/llm'
import { getSessionUser } from '@/lib/supabaseServer'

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

interface TailorContact {
  name?: string
  dept?: string
  area?: string
  researchSummary?: string
  topicKeywords?: string
  recentPapers?: Array<{ title: string; url?: string; year?: string }>
}

function buildGeneratePrompt(sections: Record<string, any>, format: string, contact?: TailorContact): string {
  const p = sections.personal ?? {}
  const isModern = format === 'modern'

  const contact_ = [p.email, p.phone, p.location, p.linkedin, p.github].filter(Boolean).join(' | ')

  const tailoringBlock = contact
    ? `

--- TAILORING CONTEXT (do not print this section in the resume; use it only to guide the summary line) ---
This resume is for an application to Professor ${contact.name || '(name)'} in the ${contact.dept || 'unknown'} department, who works on "${contact.area || 'unknown area'}".
Research summary: ${contact.researchSummary || 'Not available'}
Relevant keywords: ${contact.topicKeywords || 'none listed'}
Relevant recent papers/projects: ${
        contact.recentPapers?.length
          ? contact.recentPapers.slice(0, 3).map(pp => `${pp.title}${pp.url ? ` (${pp.url})` : ''}`).join('; ')
          : 'None listed — do not invent a specific paper reference'
      }

Tailoring instructions:
- ONLY rewrite the Professional Summary line to reference this professor's research area, grounded in the student's actual stated skills/interests below — do not invent new experience.
- If a relevant paper is listed above, you may reference at most one by its real title — never invent a paper title or URL. If none are listed, do not reference any specific paper.
- Do NOT reorder, add, or remove any content in Education, Experience, Projects, Skills, or Additional — those sections must render exactly as if untailored.
--- END TAILORING CONTEXT ---`
    : ''

  return `Generate a complete, print-ready HTML resume that reads as if the student laid it out themselves in Word or Google Docs, not as an AI-designed document.${tailoringBlock}

REQUIRED FORMATTING (follow exactly; override any conflicting guidance below):
- Font: Times New Roman throughout. Name 16px, section headings 13px, all body and sub-line text 11px. Line height about 1.3.
- One page, black and white only, ATS-clean (no tables, columns, text boxes, images, icons, or color).
- Section order: Education, Technical Skills, Professional Experience, Projects, then Leadership or Extra-Curricular Activities. Always include a Leadership or Extra-Curricular section (draw it from the Additional content; if none is present, still add the heading with one placeholder line "[Add a leadership or extra-curricular activity]").
- Every section uses bullet points. In Professional Experience and Projects, lead each bullet with the achievement.
- For each independent project, put its GitHub repo or live URL in parentheses right after the project name.
- Phone: US format without the +1 country code.
- Do not show GPA or CGPA unless it is explicitly present in the content.
- Within each section, list entries in reverse chronological order (most recent first). For ongoing or future dates, write "Expected <Month Year>".
- Do not use em dashes or en dashes anywhere; use commas, colons, periods, or parentheses. Write date ranges as "2022 to 2025".

WORDING — DO NOT REWRITE THE STUDENT'S CONTENT:
- Reproduce the summary, bullet points, and descriptions EXACTLY as given in the content below. Do not rephrase, embellish, expand, or "improve" the wording.
- Never insert generic resume-cliché phrases the student didn't write themselves: "leveraged", "spearheaded", "proven track record", "results-driven", "passionate about", "dynamic", "synergy", "utilized", "responsible for", "team player", "detail-oriented", "cutting-edge", "seamlessly", "robust solution". If a bullet is short or plain, leave it short and plain.
- Do not add adjectives, adverbs, or filler clauses that aren't in the source text.
- Do not convert straightforward statements into rhetorical "not just X, but Y" or "X, enabling Y" constructions.
- Avoid em dashes (—) unless the student's own text already used one; prefer plain periods or commas.
- Your only job on the text itself is: fix obvious typos, and reformat into the HTML structure below. Nothing else about the wording should change.

STYLE — LOOK HAND-MADE, NOT TEMPLATED: ${isModern
  ? 'Plain sans-serif (Arial, Helvetica, or system-ui) at 11-12px body size, like a resume typed in Google Docs. One quiet accent color used sparingly (e.g. for the name or section rules) — no gradients, no colored pill/badge shapes, no drop shadows, no icons. Section headers: simple bold text with a thin 1px bottom border, not boxes or backgrounds.'
  : 'ATS Professional. Times New Roman or Georgia, 11-12px body. Pure black text on white, no color at all. Section headers in small caps or bold with a thin 1px bottom border. This should look exactly like a resume someone formatted by hand in Microsoft Word — plain, dense, no decorative elements.'}
- No rounded corners, no box-shadows, no background-color fills, no icon glyphs, no letter-spacing tricks on body text.
- Slight natural asymmetry is fine and expected (e.g. a section with only 2 bullets next to one with 5) — do not pad or trim content to make sections look balanced.

--- CONTENT ---
Name: ${p.name || ''}
Contact: ${contact_}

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
10. Font sizes (Times New Roman): name 16px, section headings 13px, all body and sub-line text 11px
11. Line height 1.5, compact but readable
12. Return ONLY the HTML. Start with <!DOCTYPE html>`
}

export async function POST(request: Request) {
  if (!(await getSessionUser())) return Response.json({ error: 'Please sign in.' }, { status: 401 })
  let body: Record<string, any>
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: 'AI is not configured on the server yet.' }, { status: 503 })
  }

  // ── ACTION: extract ──────────────────────────────────────────
  if (body.action === 'extract') {
    const { fileData, fileType } = body
    if (!fileData) return Response.json({ error: 'No file data provided' }, { status: 400 })

    const isPdf = (fileType as string)?.includes('pdf')

    try {
      let raw: string
      if (isPdf) {
        raw = (await llmMessages([{ role: 'user', content: [
          { type: 'file', data: fileData as string, mediaType: 'application/pdf' },
          { type: 'text', text: EXTRACT_PROMPT },
        ] }], { maxTokens: 4000 })).trim()
      } else {
        const text = Buffer.from(fileData as string, 'base64').toString('utf-8')
        raw = (await llmText(`Resume:\n\n${text}\n\n---\n\n${EXTRACT_PROMPT}`, { maxTokens: 4000 })).trim()
      }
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
    const { sections, format, contact } = body
    if (!sections) return Response.json({ error: 'No sections provided' }, { status: 400 })

    try {
      const html = (await llmText(buildGeneratePrompt(sections, format ?? 'professional', contact), {
        maxTokens: 6000,
        system: contact
          ? 'You are formatting a student\'s own resume content into HTML — you are not a copywriter. Preserve their exact wording verbatim; only handle layout, structure, and typography. The result should look like a resume a student formatted themselves in Word, not an AI-designed document: plain, no decorative elements, natural asymmetry. When professor tailoring context is provided, you may adjust ONLY the summary line to reference their research area, grounded in the student\'s real background. Return only the HTML document — no explanations, no markdown.'
          : 'You are formatting a student\'s own resume content into HTML — you are not a copywriter. Preserve their exact wording verbatim; only handle layout, structure, and typography. The result should look like a resume a student formatted themselves in Word, not an AI-designed document: plain, no decorative elements, natural asymmetry. Return only the HTML document — no explanations, no markdown.',
      })).trim()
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
