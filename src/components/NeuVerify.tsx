'use client'

import { useEffect, useState } from 'react'

const mono = 'var(--font-ibm-plex-mono), monospace'
const inter = 'var(--font-inter), Inter, sans-serif'
const DISMISS_KEY = 'traceop-neu-verify-dismissed' // per tab session

interface Status { signedIn: boolean; verified: boolean; emailConfigured: boolean; neuEmail?: string | null }

export default function NeuVerify() {
  const [status, setStatus] = useState<Status | null>(null)
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    try { if (sessionStorage.getItem(DISMISS_KEY)) setDismissed(true) } catch {}
    fetch('/api/verify-neu/status').then(r => r.json()).then(setStatus).catch(() => setStatus(null))
  }, [])

  // Show only for a signed-in, not-yet-verified user once verification is enabled.
  if (!status || !status.signedIn || status.verified || !status.emailConfigured || dismissed) return null

  async function send() {
    setBusy(true); setErr('')
    try {
      const res = await fetch('/api/verify-neu/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) { setErr(d.error || 'Could not send the code.'); return }
      setStep('code')
    } catch { setErr('Could not send the code.') } finally { setBusy(false) }
  }
  async function confirm() {
    setBusy(true); setErr('')
    try {
      const res = await fetch('/api/verify-neu/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), code: code.trim() }) })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) { setErr(d.error || 'Could not verify the code.'); return }
      setStep('done')
    } catch { setErr('Could not verify the code.') } finally { setBusy(false) }
  }
  function later() { try { sessionStorage.setItem(DISMISS_KEY, '1') } catch {}; setDismissed(true) }

  const input: React.CSSProperties = { padding: '8px 11px', borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: inter, fontSize: 14 }
  const btn = (primary: boolean): React.CSSProperties => ({ padding: '8px 15px', borderRadius: 8, border: '1px solid ' + (primary ? 'var(--accent)' : 'var(--line)'), background: primary ? 'var(--accent)' : 'transparent', color: primary ? '#04120B' : 'var(--ink-soft)', fontFamily: inter, fontWeight: 600, fontSize: 13, cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1 })

  return (
    <div style={{ margin: '16px 24px 0', background: 'var(--accent-soft)', border: '1px solid var(--line-strong)', borderRadius: 12, padding: '14px 16px' }}>
      {step === 'done' ? (
        <div style={{ fontFamily: inter, fontSize: 14, color: 'var(--accent-bright)', fontWeight: 600 }}>✓ Northeastern email verified. You are set.</div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontFamily: inter, fontWeight: 600, fontSize: 14, color: 'var(--ink)' }}>Verify you are a Northeastern student</div>
            <div style={{ fontFamily: mono, fontSize: 11.5, color: 'var(--ink-soft)', marginTop: 3 }}>
              {step === 'email' ? 'Enter your Northeastern email and we will send a one-time code.' : `Enter the 6-digit code we emailed to ${email}.`}
            </div>
            {err && <div style={{ fontFamily: mono, fontSize: 11.5, color: 'var(--danger)', marginTop: 6 }}>{err}</div>}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {step === 'email' ? (
              <>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@northeastern.edu" style={{ ...input, width: 210 }} />
                <button onClick={send} disabled={busy} style={btn(true)}>{busy ? 'Sending…' : 'Send code'}</button>
              </>
            ) : (
              <>
                <input inputMode="numeric" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} placeholder="123456" style={{ ...input, width: 110, letterSpacing: '3px', textAlign: 'center' }} />
                <button onClick={confirm} disabled={busy} style={btn(true)}>{busy ? 'Verifying…' : 'Verify'}</button>
                <button onClick={() => { setStep('email'); setErr('') }} disabled={busy} style={btn(false)}>Back</button>
              </>
            )}
            <button onClick={later} disabled={busy} style={btn(false)}>Later</button>
          </div>
        </div>
      )}
    </div>
  )
}
