import { streamText, type ModelMessage } from 'ai'
import { google } from '@ai-sdk/google'
import { AI_MODEL } from '@/lib/llm'
import { rateLimit, clientIp } from '@/lib/rateLimit'
import { getSessionUser } from '@/lib/supabaseServer'

export const maxDuration = 60

const err = (msg: string, status: number, extra?: Record<string, string>) =>
  new Response(JSON.stringify({ error: msg }), { status, headers: { 'Content-Type': 'application/json', ...extra } })

const SYSTEM = `You are a sharp, honest research tutor helping a master's engineering student understand ONE specific paper. Answer ONLY from the paper text provided below.

Rules:
- Ground every answer in the paper's text. If the paper does not cover something, say plainly "The paper doesn't cover that" — do not fall back on outside knowledge or invent anything.
- Be concise and plain-spoken; expand jargon instead of repeating it. When you state a number or result, use the paper's REAL figures.
- Where useful, point to where it comes from (e.g., "in the Method section").
- If asked how to use or reproduce it, be practical for a student with limited compute.`

export async function POST(request: Request) {
  if (!(await getSessionUser())) return err('Please sign in to use AI features.', 401)

  const rl = rateLimit(`research-chat:${clientIp(request)}`, 30, 5 * 60 * 1000)
  if (!rl.ok) return err('You are going a bit fast. Please wait a moment and try again.', 429, { 'Retry-After': String(rl.retryAfter) })

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) return err('AI is not configured on the server yet.', 503)

  let body: { context?: string; title?: string; memory?: string; messages?: { role: 'user' | 'assistant'; content: string }[] }
  try { body = await request.json() } catch { return err('Invalid JSON body', 400) }

  const context = (body.context ?? '').trim()
  const messages = Array.isArray(body.messages) ? body.messages : []
  const memory = typeof body.memory === 'string' ? body.memory.trim().slice(0, 2000) : ''
  if (!context) return err('No paper context to ground the answer.', 422)
  if (!messages.length) return err('Ask a question.', 400)

  // Keep only the recent turns; ground the model in the paper via the system prompt.
  const convo: ModelMessage[] = messages.slice(-8).map(m => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content ?? '').slice(0, 4000),
  }))

  const result = streamText({
    model: google(AI_MODEL),
    system: `${SYSTEM}\n\nPAPER: ${(body.title ?? '').slice(0, 300)}\n\nPAPER TEXT:\n"""${context.slice(0, 18000)}"""${memory ? `\n\n${memory}\n(Use the student's background only to pitch explanations at the right level and connect ideas to their work — the PAPER remains the single source of truth for every factual claim.)` : ''}`,
    messages: convo,
    maxOutputTokens: 1200,
  })

  return result.toTextStreamResponse({ headers: { 'X-Content-Type-Options': 'nosniff' } })
}
