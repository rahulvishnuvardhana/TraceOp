'use client'

import { useEffect, useState } from 'react'
import { Analytics } from '@vercel/analytics/next'

const KEY = 'veleye-consent-v1'
const mono = 'var(--font-ibm-plex-mono)'

// Cookie / analytics consent. Analytics is cookieless, but we still ask first and
// only load it once the visitor accepts. Choice is remembered in local storage.
export default function ConsentGate() {
  const [consent, setConsent] = useState<'accepted' | 'declined' | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY)
      setConsent(v === 'accepted' || v === 'declined' ? v : null)
    } catch {}
    setReady(true)
  }, [])

  function choose(v: 'accepted' | 'declined') {
    try { localStorage.setItem(KEY, v) } catch {}
    setConsent(v)
  }

  return (
    <>
      {consent === 'accepted' && <Analytics />}
      {ready && consent === null && (
        <div
          role="dialog"
          aria-label="Cookie and analytics notice"
          style={{
            position: 'fixed', left: 16, right: 16, bottom: 16, zIndex: 90, maxWidth: 560, margin: '0 auto',
            background: 'var(--surface)', border: '1px solid var(--line-strong)', borderRadius: 14,
            boxShadow: 'var(--shadow-float)', padding: '14px 16px',
            display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: 220, fontFamily: mono, fontSize: 12, lineHeight: 1.6, color: 'var(--ink-soft)' }}>
            We use privacy friendly, cookieless analytics to see how the app is used. No advertising and no cross site tracking.{' '}
            <a href="/privacy" style={{ color: 'var(--accent-bright)' }}>Privacy Policy</a>.
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => choose('declined')}
              style={{ padding: '7px 14px', borderRadius: 8, background: 'transparent', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12, cursor: 'pointer' }}
            >
              Decline
            </button>
            <button
              onClick={() => choose('accepted')}
              style={{ padding: '7px 16px', borderRadius: 8, background: 'var(--accent)', border: '1px solid var(--accent)', color: '#04120B', fontFamily: mono, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              Accept
            </button>
          </div>
        </div>
      )}
    </>
  )
}
