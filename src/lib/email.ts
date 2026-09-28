// Minimal server-side email sender via Resend's REST API (no SDK dependency).
// Configure with env: RESEND_API_KEY and EMAIL_FROM (e.g. "TraceOp <verify@yourdomain>").
// Returns { ok:false } (never throws) when unconfigured or on failure, so callers
// can surface a clean message.

export interface SendEmailInput { to: string; subject: string; html: string; text?: string }

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY)
}

export async function sendEmail({ to, subject, html, text }: SendEmailInput): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY
  if (!key) return { ok: false, error: 'Email is not configured on the server yet.' }
  const from = process.env.EMAIL_FROM || 'TraceOp <onboarding@resend.dev>'
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, html, text: text ?? undefined }),
    })
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      return { ok: false, error: `Email send failed (${res.status}): ${body.slice(0, 160)}` }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Email send failed.' }
  }
}
