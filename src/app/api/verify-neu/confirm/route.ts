// Confirm the 6-digit code and mark the user as a verified Northeastern student.

import { getSessionUser } from '@/lib/supabaseServer'
import { getServiceSupabase, isSupabaseConfigured } from '@/lib/supabase'
import { rateLimit } from '@/lib/rateLimit'
import { hashCode, OTP_MAX_ATTEMPTS } from '@/lib/otp'

export const runtime = 'nodejs'

const err = (msg: string, status: number, extra?: Record<string, string>) =>
  new Response(JSON.stringify({ error: msg }), { status, headers: { 'Content-Type': 'application/json', ...extra } })

export async function POST(request: Request) {
  const user = await getSessionUser()
  if (!user) return err('Please sign in first.', 401)

  const rl = rateLimit(`neu-confirm:${user.id}`, 10, 10 * 60 * 1000)
  if (!rl.ok) return err('Too many attempts. Please wait a moment.', 429, { 'Retry-After': String(rl.retryAfter) })
  if (!isSupabaseConfigured) return err('Server not configured.', 503)

  let body: { email?: string; code?: string }
  try { body = await request.json() } catch { return err('Invalid request.', 400) }
  const email = (body.email || '').trim().toLowerCase()
  const code = (body.code || '').trim()
  if (!/^\d{6}$/.test(code)) return err('Enter the 6-digit code.', 400)

  const sb = getServiceSupabase()
  const { data: row, error } = await sb.from('otp_codes')
    .select('email, code_hash, expires_at, attempts')
    .eq('user_id', user.id).eq('purpose', 'neu_verify').maybeSingle()
  if (error || !row) return err('Request a code first.', 400)

  const clear = () => sb.from('otp_codes').delete().eq('user_id', user.id).eq('purpose', 'neu_verify')

  if (new Date(row.expires_at).getTime() < Date.now()) { await clear(); return err('That code expired. Request a new one.', 400) }
  if ((row.attempts ?? 0) >= OTP_MAX_ATTEMPTS) { await clear(); return err('Too many attempts. Request a new code.', 429) }

  await sb.from('otp_codes').update({ attempts: (row.attempts ?? 0) + 1 }).eq('user_id', user.id).eq('purpose', 'neu_verify')

  if (row.email !== email || row.code_hash !== hashCode(code, user.id)) {
    return err('Incorrect code. Please check and try again.', 400)
  }

  await sb.from('profiles').update({ neu_email: email, neu_verified: true }).eq('id', user.id)
  await clear()
  return Response.json({ ok: true, verified: true, neuEmail: email })
}
