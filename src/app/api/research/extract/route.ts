import { generateText } from 'ai'
import { google } from '@ai-sdk/google'
import { getSessionUser } from '@/lib/supabaseServer'
import { AI_MODEL } from '@/lib/llm'
import { parseArxivId, fetchArxivMeta, fetchArxivFullText } from '@/lib/arxiv'
import { BRIEF_PROMPT } from '@/lib/researchBrief'

export const maxDuration = 60

function parseJson(raw: string): Record<string, unknown> | null {
  const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const m = cleaned.match(/\{[\s\S]*\}/)
    if (m) { try { return JSON.parse(m[0]) } catch { return null } }
    return null
  }
}

/** Assemble the extraction text: always include the abstract (it states headline
 * results), the paper start, and — for long papers — the results/experiments region
 * so "results" and "how the results were obtained" can be filled. */
function buildSource(abstract: string, fullText: string): string {
  const abs = abstract ? `ABSTRACT:\n${abstract.trim()}` : ''
  if (!fullText) return abs
  const HEAD = 42000, RES = 24000
  let body = fullText.slice(0, HEAD)
  if (fullText.length > HEAD) {
    const from = 15000 // skip early "results" mentions in the intro
    const rel = fullText.slice(from).search(/(?:experiments?|main results|\bresults\b|evaluation|empirical|ablation)/i)
    body += rel >= 0
      ? `\n\n[...]\n\n${fullText.slice(from + rel, from + rel + RES)}`
      : `\n\n${fullText.slice(HEAD, HEAD + RES)}`
  }
  return [abs, `PAPER:\n${body}`].filter(Boolean).join('\n\n')
}

export async function POST(request: Request) {
  if (!(await getSessionUser())) return Response.json({ error: 'Please sign in.' }, { status: 401 })

  let body: { input?: string }
  try { body = await request.json() } catch { return Response.json({ error: 'Invalid JSON body' }, { status: 400 }) }

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: 'AI is not configured on the server yet.' }, { status: 503 })
  }

  const id = parseArxivId(body.input ?? '')
  if (!id) {
    return Response.json({ error: 'Enter an arXiv link or ID — e.g. arxiv.org/abs/2401.12345 or 2401.12345.' }, { status: 422 })
  }

  const meta = await fetchArxivMeta(id)
  if (!meta) {
    return Response.json({ error: "Couldn't find that paper on arXiv. Check the link or ID." }, { status: 404 })
  }

  // Best-effort full text; fall back to the abstract so we always return something honest.
  let fullText = ''
  if (process.env.FIRECRAWL_API_KEY) {
    fullText = await fetchArxivFullText(id, process.env.FIRECRAWL_API_KEY)
  }
  const confidence: 'high' | 'low' = fullText ? 'high' : 'low'
  const source = buildSource(meta.abstract, fullText)
  if (!source) {
    return Response.json({ error: 'No readable text found for this paper.' }, { status: 422 })
  }

  const prompt =
    `${BRIEF_PROMPT}\n\nPAPER METADATA:\nTitle: ${meta.title}\nAuthors: ${meta.authors.join(', ')}\n` +
    `Published: ${meta.published}\nCategories: ${meta.categories.join(', ')}\n\n` +
    `PAPER TEXT${fullText ? '' : ' (ABSTRACT ONLY — full text unavailable, so keep claims conservative)'}:\n"""${source}"""`

  try {
    const { text } = await generateText({ model: google(AI_MODEL), maxOutputTokens: 8000, prompt })
    const brief = parseJson(text)
    if (!brief) {
      return Response.json({ error: 'Could not build the brief for this paper. Try again.' }, { status: 422 })
    }
    return Response.json({ meta, brief, confidence, hadFullText: !!fullText, context: source.slice(0, 18000) })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Extraction failed'
    return Response.json({ error: msg }, { status: 500 })
  }
}
