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

  let body: { message?: unknown; rating?: unknown; page?: unknown; company?: unknown; feature?: unknown }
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

    // Testimonial pipeline: only when the user opts in (feature) and is signed in
    // (we need a real name to attribute). 4+ stars publishes immediately; under 4
    // waits for owner approval (published = false). Best-effort: never fail the
    // feedback request if the testimonials table is absent or the write errors.
    let featured: 'published' | 'pending' | null = null
    if (body.feature === true && user?.id) {
      try {
        const { data: prof } = await sb.from('profiles').select('name').eq('id', user.id).single()
        const display = displayName(typeof prof?.name === 'string' ? prof.name : '')
        if (display) {
          const published = rating != null && rating >= 4
          const { error: tErr } = await sb.from('testimonials').upsert(
            { user_id: user.id, display_name: display, quote: message, rating, published },
            { onConflict: 'user_id' },
          )
          if (!tErr) featured = published ? 'published' : 'pending'
        }
      } catch { /* testimonials table not set up yet — ignore */ }
    }

    return NextResponse.json({ ok: true, stored: true, featured })
  } catch {
    return NextResponse.json({ error: 'Could not save your feedback.' }, { status: 500 })
  }
}

/** "Rahul Vishnuvardhana" -> "Rahul V." Public display: first name + last initial. */
function displayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return ''
  if (parts.length === 1) return parts[0].slice(0, 40)
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`.slice(0, 60)
}
