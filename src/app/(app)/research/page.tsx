'use client'

import { useEffect, useRef, useState } from 'react'
import { useTrackerState } from '@/lib/storage'
import { PageHero, Card } from '@/components/ui'
import { Icon } from '@/components/Icon'
import { PAPERS_KEY, type ResearchBrief, type SavedPaper } from '@/lib/researchBrief'
import { loadUserMemoryBlock } from '@/lib/memory'
import type { Contact } from '@/lib/types'

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'

type ApiResult = {
  meta: { id: string; title: string; authors: string[]; published: string; categories: string[]; absUrl: string; pdfUrl: string }
  brief: ResearchBrief
  confidence: 'high' | 'low'
  context?: string
}

// ── keyword overlap for the "relevance to you" tie-in ──
const STOP = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'using', 'use', 'based', 'via', 'are', 'was', 'can', 'into', 'our', 'their', 'not', 'but', 'via', 'new', 'ные', 'also', 'such', 'these', 'than', 'then', 'when', 'have', 'has', 'via'])
function terms(s: string): string[] {
  return [...new Set((s || '').toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || [])].filter(t => !STOP.has(t))
}
function shared(a: string[], b: string[]): string[] {
  const setB = new Set(b)
  return a.filter(t => setB.has(t))
}

function loadLibrary(): SavedPaper[] {
  try { return JSON.parse(localStorage.getItem(PAPERS_KEY) || '[]') } catch { return [] }
}
function saveLibrary(list: SavedPaper[]) {
  try { localStorage.setItem(PAPERS_KEY, JSON.stringify(list.slice(0, 100))) } catch {}
}

const inputStyle: React.CSSProperties = {
  flex: 1, minWidth: 240, background: 'var(--surface-alt)', border: '1px solid var(--line)', borderRadius: 9,
  padding: '11px 13px', color: 'var(--ink)', fontFamily: mono, fontSize: 13,
}

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontFamily: mono, fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-soft)', marginBottom: 8 }}>{children}</div>
}
function Bullets({ items, color = 'var(--accent)' }: { items: string[]; color?: string }) {
  if (!items?.length) return <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>not stated</div>
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
      {items.map((b, i) => (
        <li key={i} style={{ display: 'flex', gap: 9, alignItems: 'flex-start', fontFamily: 'var(--font-inter)', fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink)' }}>
          <span style={{ color, marginTop: 6, width: 5, height: 5, borderRadius: 999, background: color, flexShrink: 0 }} />
          <span>{b}</span>
        </li>
      ))}
    </ul>
  )
}
function Prose({ children }: { children: React.ReactNode }) {
  return <p style={{ fontFamily: 'var(--font-inter)', fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink)', margin: 0 }}>{children || <span style={{ color: 'var(--ink-muted)' }}>not stated</span>}</p>
}

function RelevanceToYou({ result, contacts, interests }: { result: ApiResult; contacts: Contact[]; interests: string }) {
  const paperTerms = terms([result.meta.title, result.meta.categories.join(' '), result.brief.tldr, result.brief.techStack?.map(t => t.name).join(' ') || ''].join(' '))
  const mine = terms(interests)
  const sharedWithMe = shared(paperTerms, mine).slice(0, 8)
  const matchedProfs = contacts
    .map(c => ({ c, hits: shared(paperTerms, terms(`${c.area} ${c.topicKeywords} ${c.researchSummary}`)) }))
    .filter(x => x.hits.length > 0 && x.c.name.trim())
    .sort((a, b) => b.hits.length - a.hits.length)
    .slice(0, 4)

  return (
    <Card style={{ borderColor: 'var(--line-strong)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <span style={{ color: 'var(--accent)' }}><Icon name="target" size={16} /></span>
        <span style={{ fontFamily: grotesk, fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>Relevance to your hunt</span>
      </div>
      <Label>Overlap with your research interests</Label>
      {sharedWithMe.length ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {sharedWithMe.map(t => <span key={t} className="chip" style={{ background: 'var(--accent-soft)', color: 'var(--accent-bright)' }}>{t}</span>)}
        </div>
      ) : <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', marginBottom: 14 }}>No direct term overlap with your profile interests{interests ? '' : ' — add research interests in your Profile to score this'}.</div>}

      <Label>Tracked professors this connects to</Label>
      {matchedProfs.length ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {matchedProfs.map(({ c, hits }) => (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: mono, fontSize: 12 }}>
              <span style={{ color: 'var(--ink-soft)' }}><Icon name="users" size={14} /></span>
              <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{c.name}</span>
              <span style={{ color: 'var(--ink-muted)' }}>shares</span>
              <span style={{ color: 'var(--accent-bright)' }}>{hits.slice(0, 3).join(', ')}</span>
            </div>
          ))}
          <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginTop: 4 }}>
            Outreach angle: reference this paper when you email them — it shows you know their area.
          </div>
        </div>
      ) : <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>None of your tracked professors overlap yet. Add faculty from the Faculty page to connect papers to people.</div>}
    </Card>
  )
}

function ChatPanel({ context, title }: { context?: string; title: string }) {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const suggestions = [
    'Explain the method in simple terms',
    'How strong are the results, really?',
    'What would it take for me to reproduce this?',
    "What's the biggest limitation?",
    'How could I extend this for my own project?',
  ]

  async function ask(q?: string) {
    const question = (q ?? input).trim()
    if (!question || busy || !context) return
    setInput('')
    const next = [...messages, { role: 'user' as const, content: question }]
    setMessages([...next, { role: 'assistant' as const, content: '' }])
    setBusy(true)
    try {
      const res = await fetch('/api/research/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context, title, messages: next, memory: loadUserMemoryBlock(`${question} ${title}`) }),
      })
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}))
        setMessages(m => { const c = [...m]; c[c.length - 1] = { role: 'assistant' as const, content: j.error || 'Something went wrong.' }; return c })
        return
      }
      const reader = res.body.getReader(); const dec = new TextDecoder(); let acc = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        acc += dec.decode(value, { stream: true })
        setMessages(m => { const c = [...m]; c[c.length - 1] = { role: 'assistant' as const, content: acc }; return c })
      }
    } catch {
      setMessages(m => { const c = [...m]; c[c.length - 1] = { role: 'assistant' as const, content: 'Network error — try again.' }; return c })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card style={{ borderColor: 'var(--line-strong)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <span style={{ color: 'var(--accent)' }}><Icon name="sparkle" size={16} /></span>
        <span style={{ fontFamily: grotesk, fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>Ask this paper</span>
        <span style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--ink-muted)' }}>grounded in the paper — it says when the paper doesn&apos;t cover something</span>
      </div>

      {!context ? (
        <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>Re-decode this paper to enable chat.</div>
      ) : (
        <>
          {messages.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 380, overflowY: 'auto', marginBottom: 12, paddingRight: 4 }}>
              {messages.map((msg, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{
                    maxWidth: '85%', padding: '9px 12px', borderRadius: 10, fontFamily: 'var(--font-inter)', fontSize: 13.5, lineHeight: 1.55, whiteSpace: 'pre-wrap',
                    background: msg.role === 'user' ? 'var(--accent-soft)' : 'var(--surface-alt)',
                    color: msg.role === 'user' ? 'var(--accent-bright)' : 'var(--ink)',
                    border: '1px solid ' + (msg.role === 'user' ? 'var(--line-strong)' : 'var(--line)'),
                  }}>
                    {msg.content || (busy && i === messages.length - 1 ? '…' : '')}
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>
          )}

          {messages.length === 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {suggestions.map(s => (
                <button key={s} onClick={() => ask(s)} disabled={busy} className="ui-btn" style={{ padding: '6px 11px', borderRadius: 999, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 11.5, cursor: 'pointer' }}>{s}</button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ask() }} placeholder="Ask anything about this paper…" style={inputStyle} aria-label="Ask this paper" />
            <button onClick={() => ask()} disabled={busy || !input.trim()} className="ui-btn" style={{ padding: '11px 16px', borderRadius: 9, background: 'var(--accent)', color: '#04120B', border: '1px solid var(--accent)', fontFamily: grotesk, fontWeight: 600, fontSize: 13, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name="arrow-right" size={14} /> {busy ? '…' : 'Ask'}
            </button>
          </div>
        </>
      )}
    </Card>
  )
}

function BriefView({ result, contacts, interests, onSave, saved }: { result: ApiResult; contacts: Contact[]; interests: string; onSave: () => void; saved: boolean }) {
  const b = result.brief
  const m = result.meta
  const readColor = (r: string) => (r === 'read' ? 'var(--accent-bright)' : r === 'skim' ? 'var(--gold)' : 'var(--ink-muted)')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Paper header */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 style={{ fontFamily: grotesk, fontSize: 19, fontWeight: 700, color: 'var(--ink)', margin: 0, lineHeight: 1.25 }}>{m.title}</h2>
            <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', marginTop: 8 }}>
              {m.authors.slice(0, 6).join(', ')}{m.authors.length > 6 ? ' et al.' : ''} · {m.published}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {m.categories.slice(0, 5).map(c => <span key={c} className="chip" style={{ background: 'var(--surface-high)', color: 'var(--ink-soft)' }}>{c}</span>)}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            <button onClick={onSave} disabled={saved} className="ui-btn" style={{ padding: '8px 14px', borderRadius: 9, background: saved ? 'var(--surface-alt)' : 'var(--accent)', color: saved ? 'var(--ink-soft)' : '#04120B', border: '1px solid ' + (saved ? 'var(--line)' : 'var(--accent)'), fontFamily: grotesk, fontWeight: 600, fontSize: 13, cursor: saved ? 'default' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Icon name={saved ? 'check' : 'bolt'} size={14} /> {saved ? 'Saved' : 'Save to library'}
            </button>
            <div style={{ display: 'flex', gap: 10, fontFamily: mono, fontSize: 11.5 }}>
              <a href={m.absUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-bright)', textDecoration: 'none' }}>arXiv ↗</a>
              <a href={m.pdfUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-bright)', textDecoration: 'none' }}>PDF ↗</a>
            </div>
          </div>
        </div>
        {result.confidence === 'low' && (
          <div style={{ marginTop: 14, padding: '9px 12px', borderRadius: 8, background: 'var(--gold-soft)', border: '1px solid var(--line-gold)', fontFamily: mono, fontSize: 11.5, color: 'var(--gold-bright)' }}>
            Full text was unavailable — this brief is built from the abstract only, so it stays conservative.
          </div>
        )}
      </Card>

      {/* TL;DR */}
      <Card style={{ background: 'linear-gradient(120deg, #08130E 0%, #0C1A16 60%, #091512 100%)', borderColor: 'var(--line-strong)' }}>
        <Label>Read in 60 seconds</Label>
        <p style={{ fontFamily: 'var(--font-inter)', fontSize: 15, lineHeight: 1.6, color: 'var(--ink)', margin: 0 }}>{b.tldr}</p>
      </Card>

      {/* Problem / Solution grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <Card><Label>Problem</Label><Prose>{b.problem}</Prose></Card>
        <Card><Label>Why it matters</Label><Prose>{b.whyItMatters}</Prose></Card>
        <Card><Label>Prior work & limits</Label><Prose>{b.priorLimitations}</Prose></Card>
        <Card><Label>The solution</Label><Prose>{b.solution}</Prose></Card>
      </div>

      {/* How it works */}
      <Card><Label>How it works</Label><Bullets items={b.howItWorks} /></Card>

      {/* Tech stack + Data */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <Card>
          <Label>Tech stack & why</Label>
          {b.techStack?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {b.techStack.map((t, i) => (
                <div key={i} style={{ fontFamily: 'var(--font-inter)', fontSize: 13, color: 'var(--ink)' }}>
                  <span style={{ fontFamily: mono, color: 'var(--accent-bright)' }}>{t.name}</span>
                  {t.why ? <span style={{ color: 'var(--ink-soft)' }}> — {t.why}</span> : null}
                </div>
              ))}
            </div>
          ) : <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>not stated</div>}
        </Card>
        <Card><Label>Data</Label><Prose>{b.data}</Prose></Card>
      </div>

      {/* Results + Limitations */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <Card><Label>Results (paper's numbers)</Label><Bullets items={b.results} /></Card>
        <Card><Label>Limitations & open questions</Label><Bullets items={b.limitations} color="var(--gold)" /></Card>
      </div>

      {/* How the results were obtained */}
      {b.howObtained?.length ? (
        <Card>
          <Label>How the results were obtained</Label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {b.howObtained.map((h, i) => (
              <div key={i} style={{ fontFamily: 'var(--font-inter)', fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink)' }}>
                <span style={{ fontFamily: mono, color: 'var(--accent-bright)' }}>{h.result}</span>
                {h.method ? <span style={{ color: 'var(--ink-soft)' }}> — {h.method}</span> : null}
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* For your project — the signature section */}
      <Card style={{ borderColor: 'var(--line-strong)', boxShadow: 'var(--glow-accent)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <span style={{ color: 'var(--accent)' }}><Icon name="clipboard-check" size={16} /></span>
          <span style={{ fontFamily: grotesk, fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>For your project</span>
        </div>
        <Label>How you could use / build on it</Label>
        <Prose>{b.forYourProject?.howToUse}</Prose>
        <div style={{ marginTop: 14 }}><Label>Extension ideas</Label><Bullets items={b.forYourProject?.extensionIdeas || []} /></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, marginTop: 14 }}>
          <div><Label>Difficulty to reproduce</Label><div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink)' }}>{b.forYourProject?.difficulty || 'not stated'}</div></div>
          <div><Label>Compute needed</Label><div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink)' }}>{b.forYourProject?.computeNeeds || 'not stated'}</div></div>
        </div>
        <div style={{ marginTop: 14 }}>
          <Label>Skills you'd need</Label>
          {b.forYourProject?.skillsNeeded?.length ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {b.forYourProject.skillsNeeded.map((s, i) => <span key={i} className="chip" style={{ background: 'var(--surface-high)', color: 'var(--ink-soft)' }}>{s}</span>)}
            </div>
          ) : <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>not stated</div>}
        </div>
      </Card>

      {/* How to improve it + the paper's own future work */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <Card style={{ borderColor: 'var(--line-strong)' }}>
          <Label>How to improve it</Label>
          <Bullets items={b.improvements || []} />
          <div style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 10 }}>Ideas to push it further — suggestions, not claims from the paper.</div>
        </Card>
        <Card>
          <Label>Future work (from the paper)</Label>
          <Bullets items={b.futureWork || []} color="var(--ink-soft)" />
        </Card>
      </div>

      {/* Relevance to your hunt */}
      <RelevanceToYou result={result} contacts={contacts} interests={interests} />

      {/* Ask this paper — grounded chat agent */}
      <ChatPanel context={result.context} title={m.title} />

      {/* Reading map + Jargon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <Card>
          <Label>Reading map — what to actually read</Label>
          {b.readingMap?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {b.readingMap.map((r, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'baseline', fontFamily: mono, fontSize: 12 }}>
                  <span style={{ color: readColor(r.read), textTransform: 'uppercase', width: 42, flexShrink: 0, fontWeight: 600 }}>{r.read}</span>
                  <span style={{ color: 'var(--ink)', flexShrink: 0, minWidth: 90 }}>{r.section}</span>
                  <span style={{ color: 'var(--ink-muted)' }}>{r.why}</span>
                </div>
              ))}
            </div>
          ) : <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>not stated</div>}
        </Card>
        <Card>
          <Label>Jargon, in plain English</Label>
          {b.jargon?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {b.jargon.map((j, i) => (
                <div key={i} style={{ fontFamily: 'var(--font-inter)', fontSize: 13, color: 'var(--ink)' }}>
                  <span style={{ fontFamily: mono, color: 'var(--accent-bright)' }}>{j.term}</span>
                  <span style={{ color: 'var(--ink-soft)' }}> — {j.plain}</span>
                </div>
              ))}
            </div>
          ) : <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>not stated</div>}
        </Card>
      </div>

      <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', textAlign: 'center', padding: '4px 0' }}>
        Built from public arXiv text only. Fields the paper doesn&apos;t state are marked &quot;not stated&quot; — never invented.
      </div>
    </div>
  )
}

export default function ResearchPage() {
  const { state } = useTrackerState()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<ApiResult | null>(null)
  const [library, setLibrary] = useState<SavedPaper[]>([])
  const [savedId, setSavedId] = useState<string | null>(null)

  useEffect(() => { setLibrary(loadLibrary()) }, [])

  const contacts = state?.contacts ?? []
  const interests = `${state?.profile?.researchInterests ?? ''} ${state?.profile?.skills ?? ''}`

  async function decode(value?: string) {
    const q = (value ?? input).trim()
    if (!q) return
    setLoading(true); setError(''); setResult(null); setSavedId(null)
    try {
      const res = await fetch('/api/research/extract', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input: q }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Something went wrong.'); return }
      setResult(json)
      if (library.some(p => p.id === json.meta.id)) setSavedId(json.meta.id)
    } catch {
      setError('Network error — try again.')
    } finally {
      setLoading(false)
    }
  }

  function save() {
    if (!result) return
    const entry: SavedPaper = { ...result.meta, brief: result.brief, confidence: result.confidence, context: result.context, savedAt: new Date().toISOString() }
    const next = [entry, ...library.filter(p => p.id !== entry.id)]
    setLibrary(next); saveLibrary(next); setSavedId(entry.id)
  }
  function openSaved(p: SavedPaper) {
    setResult({ meta: p, brief: p.brief, confidence: p.confidence, context: p.context }); setSavedId(p.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function removeSaved(id: string) {
    const next = library.filter(p => p.id !== id); setLibrary(next); saveLibrary(next)
  }

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '22px 26px 80px' }}>
      <PageHero
        title="Papers"
        subtitle="Paste an arXiv link and get a builder's brief — problem, solution, tech stack, results, and exactly how to use it for your own project. Honest: it only reports what the paper says."
      >
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') decode() }}
            placeholder="arxiv.org/abs/2401.12345  ·  or just  2401.12345"
            style={inputStyle}
            aria-label="arXiv link or ID"
          />
          <button
            onClick={() => decode()} disabled={loading || !input.trim()} className="ui-btn"
            style={{ padding: '11px 20px', borderRadius: 9, background: 'var(--accent)', color: '#04120B', border: '1px solid var(--accent)', fontFamily: grotesk, fontWeight: 600, fontSize: 14, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 7 }}
          >
            <Icon name="sparkle" size={15} /> {loading ? 'Decoding…' : 'Decode paper'}
          </button>
        </div>
      </PageHero>

      {error && (
        <Card style={{ borderColor: 'var(--line-gold)', background: 'var(--gold-soft)', marginBottom: 16 }}>
          <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--gold-bright)' }}>{error}</div>
        </Card>
      )}

      {loading && (
        <Card style={{ marginBottom: 16 }}>
          <div className="skeleton" style={{ height: 18, width: '60%', marginBottom: 10 }} />
          <div className="skeleton" style={{ height: 12, width: '90%', marginBottom: 6 }} />
          <div className="skeleton" style={{ height: 12, width: '80%' }} />
          <div style={{ fontFamily: mono, fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 12 }}>Fetching from arXiv and decoding — this takes ~15-30s for full text.</div>
        </Card>
      )}

      {result && !loading && <BriefView result={result} contacts={contacts} interests={interests} onSave={save} saved={savedId === result.meta.id} />}

      {!result && !loading && !error && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
            Try a paper you&apos;re considering for your project. It tells you the problem it solves, how it works, the tech stack and why, its real results, what it would take to reproduce, and concrete ways to build on it — plus which of your tracked professors it connects to.
          </div>
        </Card>
      )}

      {/* Library */}
      {library.length > 0 && (
        <div style={{ marginTop: 26 }}>
          <div style={{ fontFamily: grotesk, fontSize: 15, fontWeight: 600, color: 'var(--ink)', marginBottom: 12 }}>Your library <span style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', fontWeight: 400 }}>({library.length})</span></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
            {library.map(p => (
              <Card key={p.id} className="card-lift" style={{ padding: 14, cursor: 'pointer' }}>
                <div onClick={() => openSaved(p)}>
                  <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.3, marginBottom: 6 }}>{p.title}</div>
                  <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)' }}>{p.published} · {p.categories[0] || ''}</div>
                  <div style={{ fontFamily: 'var(--font-inter)', fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 8, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.brief.tldr}</div>
                </div>
                <button onClick={() => removeSaved(p.id)} style={{ marginTop: 10, background: 'transparent', border: 'none', color: 'var(--ink-muted)', fontFamily: mono, fontSize: 11, cursor: 'pointer', padding: 0 }}>Remove</button>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
