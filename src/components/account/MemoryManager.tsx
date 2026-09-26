'use client'

import { useEffect, useState } from 'react'
import {
  loadAllMemory, addCuratedMemory, removeCuratedMemory, togglePinMemory,
  type MemoryItem, type MemorySource,
} from '@/lib/memory'

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'

const SOURCE_LABEL: Record<MemorySource, string> = {
  profile: 'From your profile',
  history: 'From your activity',
  paper: 'From papers you saved',
  user: 'Your notes',
}
const SOURCE_ORDER: MemorySource[] = ['profile', 'history', 'paper']

const chip: React.CSSProperties = {
  fontFamily: mono, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.07em',
  color: 'var(--ink-muted)', border: '1px solid var(--line)', borderRadius: 999,
  padding: '1px 7px', flexShrink: 0,
}

export default function MemoryManager() {
  const [curated, setCurated] = useState<MemoryItem[]>([])
  const [derived, setDerived] = useState<MemoryItem[]>([])
  const [input, setInput] = useState('')
  const [loaded, setLoaded] = useState(false)

  function refresh() {
    const m = loadAllMemory()
    setCurated(m.curated)
    setDerived(m.derived)
  }
  useEffect(() => { refresh(); setLoaded(true) }, [])

  function add() {
    const t = input.trim()
    if (!t) return
    setCurated(addCuratedMemory(t))
    setInput('')
  }

  const grouped = SOURCE_ORDER
    .map(src => ({ src, items: derived.filter(d => d.source === src) }))
    .filter(g => g.items.length)

  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ fontFamily: grotesk, fontSize: 16, fontWeight: 700, margin: 0 }}>What TraceOp remembers</h2>
        <span style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)' }}>
          {loaded ? `${curated.length + derived.length} facts` : '…'}
        </span>
      </div>
      <p style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', margin: '6px 0 18px', lineHeight: 1.6 }}>
        The AI uses these facts to personalize every draft, assessment, and answer, so it stops treating you like a stranger.
        Stored in this browser only; it leaves your device solely to power your own AI requests.
      </p>

      {/* Add a fact */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
          placeholder="Teach it something — e.g. “I prefer roles in Boston” or “I built a RAG pipeline in Python”"
          aria-label="Add a fact for the AI to remember"
          style={{
            flex: 1, padding: '9px 12px', borderRadius: 9, background: 'var(--surface-alt)',
            border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 13,
          }}
        />
        <button
          onClick={add}
          disabled={!input.trim()}
          className="ui-btn"
          style={{
            padding: '9px 16px', borderRadius: 9, border: '1px solid var(--line-strong)',
            background: input.trim() ? 'var(--accent-soft)' : 'var(--surface-alt)',
            color: input.trim() ? 'var(--accent-bright)' : 'var(--ink-muted)',
            fontFamily: mono, fontSize: 12, cursor: input.trim() ? 'pointer' : 'not-allowed', whiteSpace: 'nowrap',
          }}
        >
          Remember
        </button>
      </div>

      {/* Curated (user-owned) */}
      <div style={{ marginBottom: grouped.length ? 22 : 0 }}>
        <div style={{ fontFamily: mono, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--ink-soft)', marginBottom: 8 }}>
          {SOURCE_LABEL.user}
        </div>
        {curated.length === 0 ? (
          <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
            Nothing yet. Add a preference or a fact above and the AI will use it everywhere.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {curated.map(item => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--surface-alt)', border: '1px solid var(--line)', borderRadius: 9 }}>
                {item.pinned && <span style={{ ...chip, color: 'var(--accent-bright)', borderColor: 'var(--line-strong)' }}>pinned</span>}
                <span style={{ flex: 1, fontSize: 13, color: 'var(--ink)', lineHeight: 1.5, minWidth: 0 }}>{item.text}</span>
                <button
                  onClick={() => setCurated(togglePinMemory(item.id))}
                  style={{ fontFamily: mono, fontSize: 11, color: item.pinned ? 'var(--accent-bright)' : 'var(--ink-muted)', background: 'transparent', border: 'none', cursor: 'pointer', flexShrink: 0 }}
                  title={item.pinned ? 'Stop always including this' : 'Always include this in AI context'}
                >
                  {item.pinned ? 'Unpin' : 'Pin'}
                </button>
                <button
                  onClick={() => setCurated(removeCuratedMemory(item.id))}
                  style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', background: 'transparent', border: 'none', cursor: 'pointer', flexShrink: 0 }}
                  title="Forget this"
                >
                  Forget
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Derived (auto, read-only) */}
      {grouped.map(({ src, items }) => (
        <div key={src} style={{ marginTop: 18 }}>
          <div style={{ fontFamily: mono, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--ink-soft)', marginBottom: 8 }}>
            {SOURCE_LABEL[src]} <span style={{ color: 'var(--ink-muted)' }}>· auto</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {items.map(item => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--ink-soft)', lineHeight: 1.5 }}>
                <span style={{ width: 4, height: 4, borderRadius: 999, background: 'var(--line-strong)', flexShrink: 0 }} />
                <span style={{ minWidth: 0 }}>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      {loaded && curated.length === 0 && grouped.length === 0 && (
        <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', marginTop: 4, lineHeight: 1.6 }}>
          As you fill in your profile, track professors, and save papers, TraceOp will build up what it knows about you here.
        </div>
      )}
    </div>
  )
}
