'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

const USAGE_KEY = 'veleye-usage-seconds'
const STATE_KEY = 'veleye-feedback-v1'
const THRESHOLD = 3600 // one hour of active use
const TICK = 15 // seconds counted per tick

const mono = 'var(--font-ibm-plex-mono)'

export default function FeedbackPrompt() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [company, setCompany] = useState('') // honeypot, must stay empty
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [err, setErr] = useState('')
  const done = useRef(false)

  useEffect(() => {
    // Manual preview hook: /dashboard?feedback=1 opens it right away.
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('feedback') === '1') {
      setOpen(true)
      return
    }
    try { if (localStorage.getItem(STATE_KEY)) { done.current = true; return } } catch {}
    const tick = () => {
      if (done.current || document.visibilityState !== 'visible') return
      try {
        const s = Number(localStorage.getItem(USAGE_KEY) || '0') + TICK
        localStorage.setItem(USAGE_KEY, String(s))
        if (s >= THRESHOLD) { done.current = true; setOpen(true) }
      } catch {}
    }
    const id = setInterval(tick, TICK * 1000)
    return () => clearInterval(id)
  }, [])

  function dismiss() {
    try { localStorage.setItem(STATE_KEY, 'dismissed') } catch {}
    setOpen(false)
  }

  async function submit() {
    if (message.trim().length < 3) { setErr('Please write at least a few words.'); return }
    setStatus('sending'); setErr('')
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.trim(), rating, page: pathname, company }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setErr(d.error || 'Could not send. Please try again.'); setStatus('error'); return
      }
      setStatus('sent')
      try { localStorage.setItem(STATE_KEY, 'submitted') } catch {}
      setTimeout(() => setOpen(false), 1500)
    } catch { setErr('Could not send. Please try again.'); setStatus('error') }
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-label="Send feedback"
      style={{
        position: 'fixed', right: 16, bottom: 16, left: 16, zIndex: 85, maxWidth: 360, marginLeft: 'auto',
        background: 'var(--surface)', border: '1px solid var(--line-strong)', borderRadius: 14,
        boxShadow: 'var(--shadow-float)', padding: 16,
      }}
    >
      {status === 'sent' ? (
        <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--accent-bright)', padding: '6px 0' }}>Thanks for the feedback.</div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>How is TraceOp working for you?</div>
            <button onClick={dismiss} aria-label="Not now" style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>×</button>
          </div>
          <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)', marginTop: 3, marginBottom: 12 }}>A quick note helps us make it better.</div>

          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            {[1, 2, 3, 4, 5].map(n => (
              <button
                key={n}
                onClick={() => setRating(n)}
                aria-label={`Rate ${n} out of 5`}
                style={{
                  flex: 1, padding: '6px 0', borderRadius: 8, fontFamily: mono, fontSize: 13, cursor: 'pointer',
                  border: '1px solid ' + (rating === n ? 'var(--accent)' : 'var(--line)'),
                  background: rating === n ? 'var(--accent-soft)' : 'transparent',
                  color: rating === n ? 'var(--accent-bright)' : 'var(--ink-soft)',
                }}
              >
                {n}
              </button>
            ))}
          </div>

          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="What is working, and what could be better?"
            rows={3}
            maxLength={2000}
            style={{ width: '100%', resize: 'vertical', padding: '8px 10px', borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 13 }}
          />

          {/* Honeypot: hidden from people, tempting to bots. */}
          <input
            type="text" name="company" tabIndex={-1} autoComplete="off" value={company}
            onChange={e => setCompany(e.target.value)} aria-hidden="true"
            style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
          />

          {err && <div style={{ fontFamily: mono, fontSize: 11.5, color: 'var(--danger)', marginTop: 8 }}>{err}</div>}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
            <button onClick={dismiss} style={{ padding: '7px 14px', borderRadius: 8, background: 'transparent', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12, cursor: 'pointer' }}>Not now</button>
            <button onClick={submit} disabled={status === 'sending'} style={{ padding: '7px 16px', borderRadius: 8, background: 'var(--accent)', border: '1px solid var(--accent)', color: '#04120B', fontFamily: mono, fontSize: 12, fontWeight: 600, cursor: status === 'sending' ? 'default' : 'pointer', opacity: status === 'sending' ? 0.6 : 1 }}>
              {status === 'sending' ? 'Sending…' : 'Send'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
