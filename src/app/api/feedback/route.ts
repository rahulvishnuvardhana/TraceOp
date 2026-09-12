import { NextResponse } from 'next/server'
import { getServiceSupabase, isSupabaseConfigured } from '@/lib/supabase'
import { getSessionUser } from '@/lib/supabaseServer'
import { rateLimit, clientIp } from '@/lib/rateLimit'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  // Rate limit: at most 5 submissions per 10 minutes per IP.
  const ip = clientIp(req)
  const rl = rateLimit(`feedback:${ip}`, 5, 10 * 60 * 1000)
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many submissions. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } })
  }

  let body: { message?: unknown; rating?: unknown; page?: unknown; company?: unknown }
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }

  // Honeypot: a hidden field named "company" that real users never fill. If a bot
  // fills it, pretend success so it does not learn the field is a trap.
  if (typeof body.company === 'string' && body.company.trim() !== '') {
    return NextResponse.json({ ok: true })
  }

  const message = typeof body.message === 'string' ? body.message.trim() : ''
  if (message.length < 3 || message.length > 2000) {
    return NextResponse.json({ error: 'Please enter between 3 and 2000 characters.' }, { status: 400 })
  }

  let rating: number | null = null
  if (body.rating != null) {
    const r = Number(body.rating)
    if (Number.isInteger(r) && r >= 1 && r <= 5) rating = r
  }
  const page = typeof body.page === 'string' ? body.page.slice(0, 200) : null
  const userAgent = (req.headers.get('user-agent') || '').slice(0, 400)

  // No database configured locally: accept quietly so the UX still works.
  if (!isSupabaseConfigured) {
    return NextResponse.json({ ok: true, stored: false })
  }

  try {
    const user = await getSessionUser()
    const sb = getServiceSupabase()
    const { error } = await sb.from('feedback').insert({ message, rating, page, user_agent: userAgent, user_id: user?.id ?? null })
    if (error) return NextResponse.json({ error: 'Could not save your feedback.' }, { status: 500 })
    return NextResponse.json({ ok: true, stored: true })
  } catch {
    return NextResponse.json({ error: 'Could not save your feedback.' }, { status: 500 })
  }
}
