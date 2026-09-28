// Send a 6-digit code to a Northeastern email to verify the signed-in user controls
// it. Auth-required, rate-limited, server-only. The code is emailed via Resend and
// stored (hashed) in otp_codes for confirmation.

import { getSessionUser } from '@/lib/supabaseServer'
import { getServiceSupabase, isSupabaseConfigured } from '@/lib/supabase'
import { rateLimit } from '@/lib/rateLimit'
import { isNortheasternEmail } from '@/lib/authDomain'
import { sendEmail, isEmailConfigured } from '@/lib/email'
import { generateCode, hashCode, OTP_TTL_MS } from '@/lib/otp'

export const runtime = 'nodejs'

const err = (msg: string, status: number, extra?: Record<string, string>) =>
  new Response(JSON.stringify({ error: msg }), { status, headers: { 'Content-Type': 'application/json', ...extra } })

export async function POST(request: Request) {
  const user = await getSessionUser()
  if (!user) return err('Please sign in first.', 401)

  const rl = rateLimit(`neu-send:${user.id}`, 5, 10 * 60 * 1000)
  if (!rl.ok) return err('Too many requests. Please wait a moment.', 429, { 'Retry-After': String(rl.retryAfter) })

  if (!isEmailConfigured()) return err('Northeastern verification is not enabled yet.', 503)
  if (!isSupabaseConfigured) return err('Server not configured.', 503)

  let body: { email?: string }
  try { body = await request.json() } catch { return err('Invalid request.', 400) }
  const email = (body.email || '').trim().toLowerCase()
  if (!isNortheasternEmail(email)) return err('Enter a valid Northeastern email (name@northeastern.edu).', 400)

  const code = generateCode()
  const sb = getServiceSupabase()
  const { error: upErr } = await sb.from('otp_codes').upsert({
    user_id: user.id, purpose: 'neu_verify', email, code_hash: hashCode(code, user.id),
    expires_at: new Date(Date.now() + OTP_TTL_MS).toISOString(), attempts: 0, created_at: new Date().toISOString(),
  }, { onConflict: 'user_id,purpose' })
  if (upErr) return err('Could not start verification. Please try again.', 500)

  const sent = await sendEmail({
    to: email,
    subject: 'Your TraceOp verification code',
    text: `Your Northeastern verification code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    html: `<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;font-size:15px;color:#0D1311;line-height:1.6">
      <p>Your TraceOp verification code is:</p>
      <p style="font-size:30px;font-weight:700;letter-spacing:6px;margin:8px 0">${code}</p>
      <p style="color:#55625B">It expires in 10 minutes. If you did not request this, you can ignore this email.</p></div>`,
  })
  if (!sent.ok) return err('Could not send the code right now. Please try again shortly.', 502)

  return Response.json({ ok: true })
}
