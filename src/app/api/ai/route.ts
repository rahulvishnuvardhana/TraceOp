import Anthropic from '@anthropic-ai/sdk'
import { retrieveNorms } from '@/lib/rag'
import { buildPrompt, type PromptInput } from '@/lib/prompts'
import { COPILOT_RULES, verifiedProfileText, KNOWN_GAPS } from '@/lib/verifiedProfile'
import { rateLimit, clientIp } from '@/lib/rateLimit'

export async function POST(request: Request) {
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

  // Use key from user profile, fall back to server env var
  const apiKey = body.profile?.apiKey?.trim() || process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'No API key found. Add your Anthropic API key in the Profile section.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    )
  }

  const anthropic = new Anthropic({ apiKey })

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

  // Application copilot: enforce the never-fabricate rules and inject verified-profile
  // ground truth so co-op drafts use only real facts and never claim known-gap skills.
  if (body.mode === 'coop' || body.mode === 'coop_pitch' || body.mode === 'coop_resume') {
    prompt = {
      system: `${COPILOT_RULES}\n\n${prompt.system}`,
      user: `${prompt.user}\n\nGROUND TRUTH — use ONLY these verified facts; never fabricate:\n${verifiedProfileText()}\n\nKNOWN GAPS — NEVER claim these: ${KNOWN_GAPS.join(', ')}.`,
    }
  }

  const encoder = new TextEncoder()

  const readable = new ReadableStream({
    async start(controller) {
      try {
        // Pitch generation is grounded in real scraped data and needs the highest-accuracy model
        const model = body.mode === 'pitch' ? 'claude-opus-4-8' : 'claude-sonnet-5'
        const stream = anthropic.messages.stream({
          model,
          max_tokens: 1500,
          system: prompt.system,
          messages: [{ role: 'user', content: prompt.user }],
        })

        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(event.delta.text))
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'AI request failed'
        controller.enqueue(encoder.encode(`\n\n[Error: ${msg}]`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
