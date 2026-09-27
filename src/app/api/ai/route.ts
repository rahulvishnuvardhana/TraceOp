import { streamText } from 'ai'
import { google } from '@ai-sdk/google'
import { AI_MODEL } from '@/lib/llm'
import { retrieveNorms } from '@/lib/rag'
import { buildPrompt, type PromptInput } from '@/lib/prompts'
import { GENERIC_COPILOT_RULES, getUserGroundTruth } from '@/lib/copilotRules'
import { rateLimit, clientIp } from '@/lib/rateLimit'
import { getSessionUser } from '@/lib/supabaseServer'

// AI generations (especially the co-op assessment, the largest prompt) can run long.
// Without this, Vercel kills the function at its short default limit and the client
// sees a 500. 60s is the Hobby ceiling.
export const maxDuration = 60

export async function POST(request: Request) {
  // Signed-in users only — the shared server key powers AI for everyone.
  if (!(await getSessionUser())) {
    return new Response(JSON.stringify({ error: 'Please sign in to use AI features.' }), {
      status: 401, headers: { 'Content-Type': 'application/json' },
    })
  }

  // AI calls are expensive: cap at 20 per 5 minutes per IP.
  const rl = rateLimit(`ai:${clientIp(request)}`, 20, 5 * 60 * 1000)
  if (!rl.ok) {
    return new Response(JSON.stringify({ error: 'You are going a bit fast. Please wait a moment and try again.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter) },
    })
  }

  let body: PromptInput
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // One shared server key (Google Gemini free tier) powers AI for all signed-in users.
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return new Response(
      JSON.stringify({ error: 'AI is not configured on the server yet. Please try again later.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    )
  }

  let prompt: { system: string; user: string }
  try {
    prompt = buildPrompt(body)
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Ground outreach + Q&A in the knowledge-base corpus (best-effort — never blocks the draft).
  if (body.mode === 'email' || body.mode === 'pitch' || body.mode === 'followup' || body.mode === 'ask') {
    const c = body.contact
    const query =
      body.mode === 'ask'
        ? body.question?.trim() || `About a professor working on ${c?.area ?? ''}`
        : `Outreach email to a professor. Area: ${c?.area ?? ''}. ${c?.researchSummary ?? ''}`.trim()
    const norms = await retrieveNorms(query, 3)
    if (norms.length) {
      const block = norms.map(n => `- ${n.replace(/\s*\n\s*/g, ' ').trim()}`).join('\n')
      prompt = {
        ...prompt,
        system: `${prompt.system}\n\nApply these outreach best-practices from the knowledge base (use as guidance; do not quote verbatim):\n${block}`,
      }
    }
  }

  // Universal writing style for any drafted email/prose (user rule): no em/en dashes.
  if (body.mode === 'email' || body.mode === 'followup' || body.mode === 'pitch') {
    prompt = {
      ...prompt,
      system: `${prompt.system}\n\nWRITING STYLE: Do not use em dashes or en dashes anywhere; use commas, colons, periods, or parentheses, with proper grammar.`,
    }
  }

  // Application copilot: enforce the never-fabricate rules and inject verified-profile
  // ground truth so co-op drafts use only real facts and never claim known-gap skills.
  if (body.mode === 'coop' || body.mode === 'coop_pitch' || body.mode === 'coop_resume') {
    const ground = await getUserGroundTruth()
    prompt = {
      system: `${GENERIC_COPILOT_RULES}\n\n${prompt.system}`,
      user: ground
        ? `${prompt.user}\n\nGROUND TRUTH — the candidate's own verified profile; use ONLY these facts (plus anything the user states in this request) and never fabricate:\n${ground}`
        : `${prompt.user}\n\nUse ONLY facts the user explicitly provides in this request; never fabricate. If key profile details are missing, ask the candidate to complete their profile first.`,
    }
  }

  // Personal memory: a compact, relevance-ranked block the client assembles from the
  // user's own profile + history (lib/memory.ts). Grounds every mode in who this user
  // actually is. Best-effort and optional — older clients simply omit it.
  const memory = typeof body.memory === 'string' ? body.memory.trim().slice(0, 2500) : ''
  if (memory) {
    prompt = { ...prompt, system: `${prompt.system}\n\n${memory}` }
  }

  const result = streamText({
    model: google(AI_MODEL),
    system: prompt.system,
    prompt: prompt.user,
    maxOutputTokens: 1500,
    onError: ({ error }) => { console.error('[api/ai] generation error:', error) },
  })

  // Plain-text stream — the drawer reads the body directly, same as before.
  return result.toTextStreamResponse({
    headers: { 'X-Content-Type-Options': 'nosniff' },
  })
}
