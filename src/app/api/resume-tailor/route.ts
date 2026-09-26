import { streamText } from 'ai'
import { google } from '@ai-sdk/google'
import { AI_MODEL } from '@/lib/llm'
import { rateLimit, clientIp } from '@/lib/rateLimit'
import { getSessionUser } from '@/lib/supabaseServer'
import { COPILOT_RULES, verifiedProfileText, KNOWN_GAPS } from '@/lib/verifiedProfile'

export const maxDuration = 60

const err = (msg: string, status: number, extra?: Record<string, string>) =>
  new Response(JSON.stringify({ error: msg }), { status, headers: { 'Content-Type': 'application/json', ...extra } })

// COPILOT_RULES already carries the never-fabricate rules plus the user's resume/email
// formatting (X-Y-Z bullets, reverse-chron, LinkedIn full URL, no dashes, etc.). This
// prompt adds only the output structure. It is the seam where the user's own
// resume-tailoring agent memory can be substituted/extended.
const SYSTEM = `${COPILOT_RULES}

You are tailoring the candidate's MASTER RESUME to one specific job. The master resume is the ONLY source of the candidate's real facts; never add experience, skills, tools, or metrics that are not in it. Output in this exact markdown structure and nothing else:

## Fit verdict
Strong, Moderate, or Weak in one line, grounded in the JD versus the master resume.

## Requirements vs you
A markdown table: | Requirement (from the JD) | You have it? | Evidence from your resume, or GAP |. List only requirements actually named or clearly implied by the JD. Mark honest gaps as GAP; never invent evidence.

## Tailored summary
One rewritten top-of-resume summary line for this role, grounded only in real facts from the master resume.

## Bullets to reframe
2 to 5 before/after rewrites of REAL bullets from the master resume, aligned to the JD, each written with Google's X-Y-Z formula (accomplishment first, then the metric, then the method). After each rewrite append "source: <the master-resume fact it draws from>". Never invent experience.

## Keywords to add
Exact terms from the JD the resume should include, but only ones the candidate can honestly claim.

## Gaps to answer, not invent
Each JD requirement the master resume does not support, phrased as a question for the candidate to answer honestly. Never fill these silently.`

export async function POST(request: Request) {
  if (!(await getSessionUser())) return err('Please sign in to use AI features.', 401)

  const rl = rateLimit(`resume-tailor:${clientIp(request)}`, 20, 5 * 60 * 1000)
  if (!rl.ok) return err('You are going a bit fast. Please wait a moment and try again.', 429, { 'Retry-After': String(rl.retryAfter) })

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) return err('AI is not configured on the server yet.', 503)

  let body: { masterResume?: string; jd?: string; jobTitle?: string; company?: string }
  try { body = await request.json() } catch { return err('Invalid JSON body', 400) }

  const masterResume = (body.masterResume ?? '').trim()
  const jd = (body.jd ?? '').trim()
  const jobTitle = (body.jobTitle ?? '').slice(0, 200)
  const company = (body.company ?? '').slice(0, 200)
  if (!masterResume) return err('No master resume yet. Set one up in your profile first.', 422)
  if (!jd) return err('Paste a job description to tailor against.', 400)

  const prompt = `## JOB
Title: ${jobTitle || 'unknown'}
Company: ${company || 'unknown'}

Job description (verbatim, the source of truth for requirements):
"""${jd.slice(0, 8000)}"""

## MASTER RESUME (the only source of the candidate's real facts, never go beyond it)
"""${masterResume.slice(0, 12000)}"""

## GROUND TRUTH (verified facts, never fabricate)
${verifiedProfileText()}

KNOWN GAPS, never claim these: ${KNOWN_GAPS.join(', ')}.

Tailor the master resume to this job following the required section structure. Be honest and surface gaps rather than inventing.`

  const result = streamText({
    model: google(AI_MODEL),
    system: SYSTEM,
    prompt,
    maxOutputTokens: 2200,
  })

  return result.toTextStreamResponse({ headers: { 'X-Content-Type-Options': 'nosniff' } })
}
