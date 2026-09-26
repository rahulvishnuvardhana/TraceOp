'use client'

import { useEffect, useRef, useState } from 'react'
import { PageHero, Card } from '@/components/ui'
import { formatOutput } from '@/lib/formatOutput'
import { useCoopState } from '@/lib/coopStorage'
import {
  getMasterResumeText, saveMasterResume, seedMasterResumeText,
  scoreResumeAgainstJob, MASTER_RESUME_MIN, type ResumeScore,
} from '@/lib/masterResume'

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'

const field: React.CSSProperties = {
  width: '100%', padding: '9px 12px', borderRadius: 9, background: 'var(--surface-alt)',
  border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 14, outline: 'none',
}
const label: React.CSSProperties = {
  fontFamily: mono, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--ink-soft)', marginBottom: 5, display: 'block',
}

const LEVEL_COLOR: Record<ResumeScore['level'], string> = {
  strong: 'var(--accent-bright)', moderate: 'var(--gold)', weak: 'var(--danger)',
}

function Chips({ items, tone }: { items: string[]; tone: 'match' | 'gap' }) {
  if (!items.length) return null
  const c = tone === 'match'
    ? { color: 'var(--accent-bright)', border: 'var(--line-strong)', bg: 'var(--accent-soft)' }
    : { color: 'var(--gold)', border: 'color-mix(in srgb, var(--gold) 35%, transparent)', bg: 'color-mix(in srgb, var(--gold) 10%, transparent)' }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {items.map(t => (
        <span key={t} style={{ fontFamily: mono, fontSize: 11, color: c.color, background: c.bg, border: `1px solid ${c.border}`, borderRadius: 999, padding: '2px 9px' }}>{t}</span>
      ))}
    </div>
  )
}

export default function ResumePage() {
  const { jobs } = useCoopState()

  const [master, setMaster] = useState('')
  const [masterSaved, setMasterSaved] = useState('')
  const [editingMaster, setEditingMaster] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany] = useState('')
  const [jd, setJd] = useState('')

  const [score, setScore] = useState<ResumeScore | null>(null)
  const [out, setOut] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const existing = getMasterResumeText()
    setMaster(existing)
    setMasterSaved(existing)
    setEditingMaster(existing.trim().length < MASTER_RESUME_MIN)
    setLoaded(true)
  }, [])

  const hasMaster = master.trim().length >= MASTER_RESUME_MIN
  const masterDirty = master !== masterSaved

  function saveMaster() {
    const m = saveMasterResume(master, 'edited')
    setMasterSaved(m.text); setMaster(m.text); setEditingMaster(false)
  }
  function seedMaster() {
    setMaster(seedMasterResumeText()); setEditingMaster(true)
  }
  function loadCoop(id: string) {
    const j = jobs?.find(x => x.id === id)
    if (!j) return
    setJobTitle(j.title || ''); setCompany(j.company || ''); setJd(j.jobDescription || '')
  }

  async function tailor() {
    if (!hasMaster) { setErr('Add your master resume first.'); return }
    if (!jd.trim()) { setErr('Paste a job description first.'); return }
    setErr(''); setOut(''); setBusy(true)
    setScore(scoreResumeAgainstJob(master, jd)) // instant deterministic signal

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const res = await fetch('/api/resume-tailor', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masterResume: master, jd, jobTitle, company }),
        signal: controller.signal,
      })
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}))
        setErr(j.error || `Server error ${res.status}`); return
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        setOut(p => p + dec.decode(value, { stream: true }))
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const savedCoop = (jobs ?? []).filter(j => j.title?.trim() && j.jobDescription?.trim())

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '22px 26px 80px' }}>
      <PageHero
        title="Resume"
        subtitle="Keep one honest master resume, then tailor it to any job and see how well you score before you apply. It only reworks what your master resume already says."
      />

      {!loaded ? (
        <div style={{ fontFamily: mono, color: 'var(--ink-soft)', padding: 24 }}>Loading…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 16, alignItems: 'start' }}>

          {/* ── Left: master resume + job input ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Master resume */}
            <Card style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 4 }}>
                <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>Master resume</div>
                <span style={{ fontFamily: mono, fontSize: 11, color: hasMaster ? 'var(--accent-bright)' : 'var(--danger)' }}>
                  {hasMaster ? `set · ${master.trim().length} chars` : 'required — not set'}
                </span>
              </div>
              <p style={{ fontFamily: mono, fontSize: 11.5, color: 'var(--ink-soft)', margin: '0 0 10px', lineHeight: 1.6 }}>
                The single source every tailored resume is built from. Nothing here is invented; edits are yours.
              </p>

              {editingMaster ? (
                <>
                  <textarea
                    value={master}
                    onChange={e => setMaster(e.target.value)}
                    rows={12}
                    placeholder="Paste your full resume — education, experience, projects, skills…"
                    style={{ ...field, resize: 'vertical', minHeight: 220, fontFamily: mono, fontSize: 12.5, lineHeight: 1.55 }}
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
                    <button onClick={saveMaster} disabled={master.trim().length < MASTER_RESUME_MIN}
                      style={{ fontFamily: mono, fontSize: 12, padding: '7px 14px', borderRadius: 8, cursor: master.trim().length < MASTER_RESUME_MIN ? 'not-allowed' : 'pointer',
                        background: 'var(--accent-soft)', color: 'var(--accent-bright)', border: '1px solid var(--line-strong)', opacity: master.trim().length < MASTER_RESUME_MIN ? 0.5 : 1 }}>
                      Save master
                    </button>
                    {!master.trim() && (
                      <button onClick={seedMaster} style={{ fontFamily: mono, fontSize: 12, padding: '7px 14px', borderRadius: 8, cursor: 'pointer', background: 'transparent', color: 'var(--ink-soft)', border: '1px solid var(--line)' }}>
                        Seed from my profile
                      </button>
                    )}
                    {masterSaved && (
                      <button onClick={() => { setMaster(masterSaved); setEditingMaster(false) }} style={{ fontFamily: mono, fontSize: 12, padding: '7px 14px', borderRadius: 8, cursor: 'pointer', background: 'transparent', color: 'var(--ink-muted)', border: '1px solid var(--line)' }}>
                        Cancel
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ flex: 1, fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {master.split('\n').find(Boolean)?.slice(0, 80) || 'No master resume yet.'}
                  </div>
                  <button onClick={() => setEditingMaster(true)} style={{ fontFamily: mono, fontSize: 12, padding: '7px 14px', borderRadius: 8, cursor: 'pointer', background: 'transparent', color: 'var(--accent-bright)', border: '1px solid var(--line-strong)' }}>
                    {hasMaster ? 'Edit' : 'Add resume'}
                  </button>
                </div>
              )}
              {masterDirty && !editingMaster && (
                <div style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--gold)', marginTop: 6 }}>Unsaved edits — re-open to save.</div>
              )}
            </Card>

            {/* Job to tailor against */}
            <Card style={{ padding: 18 }}>
              <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)', marginBottom: 12 }}>Tailor to a job</div>

              {savedCoop.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <label style={label}>Load from a saved co-op job</label>
                  <select onChange={e => e.target.value && loadCoop(e.target.value)} defaultValue="" style={{ ...field, cursor: 'pointer' }}>
                    <option value="">Choose a saved job…</option>
                    {savedCoop.map(j => <option key={j.id} value={j.id}>{j.title}{j.company ? ` · ${j.company}` : ''}</option>)}
                  </select>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div><label style={label}>Job title</label><input value={jobTitle} onChange={e => setJobTitle(e.target.value)} placeholder="e.g. Data Engineering Intern" style={field} /></div>
                <div><label style={label}>Company</label><input value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Charles Schwab" style={field} /></div>
              </div>

              <label style={label}>Job description</label>
              <textarea value={jd} onChange={e => setJd(e.target.value)} rows={8} placeholder="Paste the full job description here…" style={{ ...field, resize: 'vertical', minHeight: 150 }} />

              <div style={{ display: 'flex', gap: 10, marginTop: 12, alignItems: 'center' }}>
                <button onClick={tailor} disabled={busy}
                  style={{ fontFamily: grotesk, fontSize: 13, fontWeight: 600, padding: '10px 18px', borderRadius: 9, cursor: busy ? 'default' : 'pointer',
                    background: 'var(--accent)', color: '#04120B', border: 'none', opacity: busy ? 0.6 : 1 }}>
                  {busy ? 'Tailoring…' : 'Tailor & score'}
                </button>
                {busy && (
                  <button onClick={() => abortRef.current?.abort()} style={{ fontFamily: mono, fontSize: 12, padding: '9px 14px', borderRadius: 9, cursor: 'pointer', background: 'var(--surface-alt)', color: 'var(--danger)', border: '1px solid var(--line)' }}>Stop</button>
                )}
              </div>
              {err && <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--danger)', marginTop: 10 }}>{err}</div>}
            </Card>
          </div>

          {/* ── Right: score + tailored output ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {score && (
              <Card style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>Keyword match</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span className="tabular-nums" style={{ fontFamily: grotesk, fontSize: 30, fontWeight: 700, color: LEVEL_COLOR[score.level], lineHeight: 1 }}>{score.score}</span>
                    <span style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-muted)' }}>/100 · {score.level}</span>
                  </div>
                </div>
                <div style={{ height: 7, borderRadius: 999, background: 'var(--surface-alt)', overflow: 'hidden', margin: '12px 0 14px' }}>
                  <div style={{ width: `${score.score}%`, height: '100%', background: LEVEL_COLOR[score.level], transition: 'width 0.4s' }} />
                </div>
                <p style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--ink-muted)', margin: '0 0 12px', lineHeight: 1.6 }}>
                  A fast keyword-coverage estimate of the JD against your master resume. The tailored brief below is the honest, requirement-by-requirement read.
                </p>
                {score.matched.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={label}>Covered ({score.matched.length})</div>
                    <Chips items={score.matched} tone="match" />
                  </div>
                )}
                {score.missing.length > 0 && (
                  <div>
                    <div style={label}>Not found in your resume ({score.missing.length})</div>
                    <Chips items={score.missing} tone="gap" />
                  </div>
                )}
              </Card>
            )}

            {(out || busy) && (
              <Card style={{ padding: 18 }}>
                <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)', marginBottom: 10 }}>Tailored brief</div>
                {out
                  ? <div className="ai-output" style={{ color: 'var(--ink)', fontSize: 13.5 }} dangerouslySetInnerHTML={{ __html: formatOutput(out) }} />
                  : <div style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)' }} className="animate-pulse">Reading the JD against your master resume…</div>}
              </Card>
            )}

            {!score && !out && !busy && (
              <Card style={{ padding: 22 }}>
                <div style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-muted)', lineHeight: 1.7 }}>
                  Paste a job on the left and hit <span style={{ color: 'var(--accent-bright)' }}>Tailor &amp; score</span>. You will get a fit score, a requirement-by-requirement match, tailored bullets in Google&apos;s X-Y-Z form, keywords to add, and the honest gaps to answer before you apply.
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
