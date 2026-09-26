'use client'

import { useEffect, useRef, useState } from 'react'
import { PageHero, Card } from '@/components/ui'
import { formatOutput } from '@/lib/formatOutput'
import { useCoopState } from '@/lib/coopStorage'
import {
  getMasterResume, saveMasterResume, sectionsToText,
  scoreResumeAgainstJob, MASTER_RESUME_MIN,
  type ResumeScore, type MasterResume,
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

type UploadStatus = 'idle' | 'reading' | 'extracting' | 'done' | 'error'

export default function ResumePage() {
  const { jobs } = useCoopState()

  const [master, setMaster] = useState<MasterResume | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle')
  const [uploadMsg, setUploadMsg] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany] = useState('')
  const [jd, setJd] = useState('')

  const [score, setScore] = useState<ResumeScore | null>(null)
  const [docHtml, setDocHtml] = useState('')
  const [docLoading, setDocLoading] = useState(false)
  const [brief, setBrief] = useState('')
  const [briefLoading, setBriefLoading] = useState(false)
  const [err, setErr] = useState('')
  const briefAbort = useRef<AbortController | null>(null)

  useEffect(() => { setMaster(getMasterResume()); setLoaded(true) }, [])

  const hasMaster = (master?.text.trim().length ?? 0) >= MASTER_RESUME_MIN
  const hasSections = !!master?.sections

  async function onFile(file: File) {
    const allowed = ['application/pdf', 'text/plain']
    if (!allowed.includes(file.type) && !file.name.endsWith('.txt')) {
      setUploadStatus('error'); setUploadMsg('Please upload a PDF or .txt resume.'); return
    }
    setUploadStatus('reading'); setUploadMsg('Reading file…')
    const b64 = await new Promise<string>((res, rej) => {
      const r = new FileReader()
      r.onload = () => res((r.result as string).split(',')[1])
      r.onerror = rej
      r.readAsDataURL(file)
    })
    setUploadStatus('extracting'); setUploadMsg('Reading your resume with AI…')
    try {
      const resp = await fetch('/api/resume-build', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'extract', fileData: b64, fileType: file.type || 'text/plain' }),
      })
      const json = await resp.json().catch(() => ({}))
      if (!resp.ok || !json.sections) { setUploadStatus('error'); setUploadMsg(json.error ?? 'Could not read the resume.'); return }
      const text = sectionsToText(json.sections)
      const m = saveMasterResume(text, { sections: json.sections, fileName: file.name, source: 'upload' })
      setMaster(m); setUploadStatus('done'); setUploadMsg(`Saved from ${file.name}.`)
    } catch (e) {
      setUploadStatus('error'); setUploadMsg((e as Error).message ?? 'Upload failed.')
    }
  }

  async function tailor() {
    if (!hasMaster) { setErr('Upload your master resume first.'); return }
    if (!jd.trim()) { setErr('Paste a job description first.'); return }
    setErr(''); setDocHtml(''); setBrief('')
    setScore(scoreResumeAgainstJob(master!.text, jd)) // instant

    // 1) Tailored resume document (downloadable) — needs the structured sections.
    if (hasSections) {
      setDocLoading(true)
      fetch('/api/resume-build', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate', sections: master!.sections, format: 'professional', job: { title: jobTitle, company, jd } }),
      })
        .then(r => r.json())
        .then(j => { if (j.html) setDocHtml(j.html); else if (j.error) setErr(j.error) })
        .catch(e => setErr((e as Error).message))
        .finally(() => setDocLoading(false))
    }

    // 2) Honest requirement-by-requirement brief (streamed).
    briefAbort.current?.abort()
    const ctrl = new AbortController()
    briefAbort.current = ctrl
    setBriefLoading(true)
    try {
      const res = await fetch('/api/resume-tailor', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masterResume: master!.text, jd, jobTitle, company }),
        signal: ctrl.signal,
      })
      if (!res.ok || !res.body) { const j = await res.json().catch(() => ({})); setErr(j.error || `Server error ${res.status}`); return }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      while (true) { const { done, value } = await reader.read(); if (done) break; setBrief(p => p + dec.decode(value, { stream: true })) }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErr((e as Error).message)
    } finally {
      setBriefLoading(false)
    }
  }

  function slug() {
    return `${(company || jobTitle || 'tailored').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-resume`
  }
  function downloadDoc() {
    if (!docHtml) return
    const blob = new Blob([docHtml], { type: 'text/html' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${slug()}.html`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  function printDoc() {
    if (!docHtml) return
    const w = window.open('', '_blank')
    if (!w) { alert('Allow pop-ups to print or save as PDF.'); return }
    w.document.write(docHtml); w.document.close()
    setTimeout(() => { w.focus(); w.print() }, 400)
  }

  function loadCoop(id: string) {
    const j = jobs?.find(x => x.id === id)
    if (!j) return
    setJobTitle(j.title || ''); setCompany(j.company || ''); setJd(j.jobDescription || '')
  }

  const savedCoop = (jobs ?? []).filter(j => j.title?.trim() && j.jobDescription?.trim())
  const busy = docLoading || briefLoading

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '22px 26px 80px' }}>
      <PageHero
        title="Resume"
        subtitle="Upload your resume once as your master, then tailor it to any job and download the tailored version. It only reworks what your master resume already says."
      />

      {!loaded ? (
        <div style={{ fontFamily: mono, color: 'var(--ink-soft)', padding: 24 }}>Loading…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 16, alignItems: 'start' }}>

          {/* ── Left: master resume + job input ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 4 }}>
                <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>Master resume</div>
                <span style={{ fontFamily: mono, fontSize: 11, color: hasMaster ? 'var(--accent-bright)' : 'var(--danger)' }}>
                  {hasMaster ? 'set' : 'required — not set'}
                </span>
              </div>
              <p style={{ fontFamily: mono, fontSize: 11.5, color: 'var(--ink-soft)', margin: '0 0 12px', lineHeight: 1.6 }}>
                Upload your resume once (PDF or .txt). Every tailored resume and score is built from it, and nothing is invented.
              </p>

              {hasMaster && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, padding: '8px 12px', background: 'var(--surface-alt)', border: '1px solid var(--line)', borderRadius: 9 }}>
                  <span style={{ color: 'var(--accent-bright)' }}>✓</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{master?.fileName || 'Master resume'}</div>
                    <div style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)' }}>
                      {master?.updatedAt ? `updated ${new Date(master.updatedAt).toLocaleDateString()}` : ''}{!hasSections ? ' · re-upload to enable a downloadable tailored document' : ''}
                    </div>
                  </div>
                </div>
              )}

              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) onFile(f) }}
                style={{
                  border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--line)'}`, borderRadius: 11,
                  background: dragOver ? 'var(--accent-soft)' : 'var(--surface-alt)', padding: '18px 16px',
                  textAlign: 'center', cursor: uploadStatus === 'extracting' || uploadStatus === 'reading' ? 'wait' : 'pointer',
                }}
              >
                {uploadStatus === 'reading' || uploadStatus === 'extracting' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 22, height: 22, border: '2px solid var(--line)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                    <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--accent-bright)' }}>{uploadMsg}</div>
                  </div>
                ) : (
                  <>
                    <div style={{ fontFamily: grotesk, fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>{hasMaster ? 'Replace master resume' : 'Drop your resume here'}</div>
                    <div style={{ fontFamily: mono, fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3 }}>PDF or .txt · AI extracts every section</div>
                  </>
                )}
              </div>
              {uploadStatus === 'error' && <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--danger)', marginTop: 8 }}>{uploadMsg}</div>}
              {uploadStatus === 'done' && <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--done)', marginTop: 8 }}>{uploadMsg}</div>}
              <input ref={fileRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" style={{ display: 'none' }}
                onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} />
            </Card>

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
                  style={{ fontFamily: grotesk, fontSize: 13, fontWeight: 600, padding: '10px 18px', borderRadius: 9, cursor: busy ? 'default' : 'pointer', background: 'var(--accent)', color: '#04120B', border: 'none', opacity: busy ? 0.6 : 1 }}>
                  {busy ? 'Tailoring…' : 'Tailor & score'}
                </button>
                {briefLoading && (
                  <button onClick={() => briefAbort.current?.abort()} style={{ fontFamily: mono, fontSize: 12, padding: '9px 14px', borderRadius: 9, cursor: 'pointer', background: 'var(--surface-alt)', color: 'var(--danger)', border: '1px solid var(--line)' }}>Stop</button>
                )}
              </div>
              {err && <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--danger)', marginTop: 10 }}>{err}</div>}
            </Card>
          </div>

          {/* ── Right: score + tailored resume document + honest brief ── */}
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
                {score.matched.length > 0 && <div style={{ marginBottom: 12 }}><div style={label}>Covered ({score.matched.length})</div><Chips items={score.matched} tone="match" /></div>}
                {score.missing.length > 0 && <div><div style={label}>Not found in your resume ({score.missing.length})</div><Chips items={score.missing} tone="gap" /></div>}
              </Card>
            )}

            {(docHtml || docLoading) && (
              <Card style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
                  <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>Tailored resume</div>
                  {docHtml && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={printDoc} style={{ fontFamily: mono, fontSize: 12, padding: '7px 12px', borderRadius: 8, cursor: 'pointer', background: 'var(--accent-soft)', color: 'var(--accent-bright)', border: '1px solid var(--line-strong)' }}>Print / Save PDF</button>
                      <button onClick={downloadDoc} style={{ fontFamily: mono, fontSize: 12, padding: '7px 12px', borderRadius: 8, cursor: 'pointer', background: 'var(--surface-alt)', color: 'var(--ink-soft)', border: '1px solid var(--line)' }}>Download HTML</button>
                    </div>
                  )}
                </div>
                {docHtml
                  ? <div style={{ border: '1px solid var(--line)', borderRadius: 10, overflow: 'hidden', background: '#fff' }}>
                      <iframe key={docHtml.length} srcDoc={docHtml} title="Tailored resume" style={{ width: '100%', height: 520, border: 'none', background: '#fff' }} />
                    </div>
                  : <div style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)' }} className="animate-pulse">Building your tailored resume document…</div>}
              </Card>
            )}

            {(brief || briefLoading) && (
              <Card style={{ padding: 18 }}>
                <div style={{ fontFamily: grotesk, fontSize: 14, fontWeight: 600, color: 'var(--ink)', marginBottom: 10 }}>Honest read: requirements &amp; gaps</div>
                {brief
                  ? <div className="ai-output" style={{ color: 'var(--ink)', fontSize: 13.5 }} dangerouslySetInnerHTML={{ __html: formatOutput(brief) }} />
                  : <div style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)' }} className="animate-pulse">Reading the JD against your master resume…</div>}
              </Card>
            )}

            {!score && !docHtml && !brief && !busy && (
              <Card style={{ padding: 22 }}>
                <div style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-muted)', lineHeight: 1.7 }}>
                  {hasMaster
                    ? <>Paste a job on the left and hit <span style={{ color: 'var(--accent-bright)' }}>Tailor &amp; score</span>. You will get a fit score, a downloadable tailored resume (Print / Save PDF), and the honest gaps to answer before you apply.</>
                    : <>Upload your resume on the left to set your master. Then tailor it to any job and download the tailored version.</>}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
