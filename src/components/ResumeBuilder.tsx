'use client'

import { useState, useRef, useEffect } from 'react'
import type { UserProfile, Contact } from '@/lib/types'

type Mode = 'fresh' | 'update'
type ResumeFormat = 'professional' | 'modern'

interface Personal {
  name: string; email: string; phone: string
  location: string; linkedin: string; github: string
}
interface Sections {
  personal: Personal
  summary: string; education: string
  experience: string; projects: string
  skills: string; additional: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  profile: UserProfile
  apiKey?: string
  contact?: Contact
  onClearContact?: () => void
}

const mono = 'var(--font-ibm-plex-mono)'
const display = 'var(--font-space-grotesk)'
const body = 'var(--font-inter), Inter, sans-serif'

const PART_LABELS = ['Identity & Summary', 'Education', 'Experience', 'Projects & Skills']

const STEP_LABELS_FRESH  = ['Setup', 'Part 1', 'Part 2', 'Part 3', 'Part 4', 'Preview']
const STEP_LABELS_UPDATE = ['Setup', 'Import',  'Part 1', 'Part 2', 'Part 3', 'Part 4', 'Preview']

function emptyPersonal(p?: UserProfile): Personal {
  return { name: p?.name ?? '', email: '', phone: '', location: '', linkedin: '', github: p?.githubUrl ?? '' }
}
function emptySections(p?: UserProfile): Sections {
  return { personal: emptyPersonal(p), summary: '', education: '', experience: '', projects: '', skills: p?.skills ?? '', additional: '' }
}

export default function ResumeBuilder({ isOpen, onClose, profile, apiKey, contact, onClearContact }: Props) {
  const [mode, setMode]       = useState<Mode>('fresh')
  const [fmt, setFmt]         = useState<ResumeFormat>('professional')
  const [step, setStep]       = useState(0)
  const [sections, setSections] = useState<Sections>(() => emptySections(profile))
  const [loading, setLoading] = useState(false)
  const [loadMsg, setLoadMsg] = useState('')
  const [error, setError]     = useState('')
  const [html, setHtml]       = useState('')
  const [editing, setEditing] = useState(false)
  const fileRef               = useRef<HTMLInputElement>(null)
  const iframeRef              = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    const doc = iframeRef.current?.contentDocument
    if (doc?.body) doc.body.contentEditable = editing ? 'true' : 'false'
  }, [editing, html])

  if (!isOpen) return null

  const steps          = mode === 'update' ? STEP_LABELS_UPDATE : STEP_LABELS_FRESH
  const totalSteps     = steps.length
  const isPreview      = step === totalSteps - 1
  const offset         = mode === 'update' ? 2 : 1   // steps before Part 1
  const partIndex      = step - offset                // 0-3 during part steps
  const isImportStep   = mode === 'update' && step === 1
  const isPart         = partIndex >= 0 && partIndex <= 3

  const stepTitle = step === 0 ? 'Setup'
    : isImportStep ? 'Import Existing Resume'
    : isPart ? `Part ${partIndex + 1} of 4 — ${PART_LABELS[partIndex]}`
    : 'Preview & Download'

  function goNext() { setStep(s => Math.min(s + 1, totalSteps - 1)) }
  function goBack() { setStep(s => Math.max(s - 1, 0)) }

  function changeMode(m: Mode) { setMode(m); setStep(0); setError('') }

  function set<K extends keyof Sections>(key: K, val: Sections[K]) {
    setSections(prev => ({ ...prev, [key]: val }))
  }
  function setP<K extends keyof Personal>(key: K, val: string) {
    setSections(prev => ({ ...prev, personal: { ...prev.personal, [key]: val } }))
  }

  // ── File upload + AI extract ──
  async function handleFile(file: File) {
    if (!apiKey) { setError('Add your Anthropic API key in Profile first.'); return }
    setLoading(true); setLoadMsg('Reading file…'); setError('')
    try {
      const b64 = await new Promise<string>((res, rej) => {
        const r = new FileReader()
        r.onload = () => res((r.result as string).split(',')[1])
        r.onerror = rej
        r.readAsDataURL(file)
      })
      setLoadMsg('Extracting sections with AI…')
      const resp = await fetch('/api/resume-build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'extract', fileData: b64, fileType: file.type || 'text/plain', apiKey }),
      })
      const json = await resp.json()
      if (!resp.ok || json.error) throw new Error(json.error ?? 'Extraction failed')
      const s = json.sections
      setSections({
        personal: {
          name:     s.personal?.name     ?? '',
          email:    s.personal?.email    ?? '',
          phone:    s.personal?.phone    ?? '',
          location: s.personal?.location ?? '',
          linkedin: s.personal?.linkedin ?? '',
          github:   s.personal?.github   ?? '',
        },
        summary:    s.summary    ?? '',
        education:  s.education  ?? '',
        experience: s.experience ?? '',
        projects:   s.projects   ?? '',
        skills:     s.skills     ?? '',
        additional: s.additional ?? '',
      })
      setStep(offset) // jump to Part 1
    } catch (e: any) {
      setError(e.message ?? 'Failed to extract resume')
    } finally {
      setLoading(false); setLoadMsg('')
    }
  }

  // ── AI generate HTML resume ──
  async function generateResume() {
    if (!apiKey) { setError('Add your Anthropic API key in Profile first.'); return }
    setLoading(true); setLoadMsg('Generating your resume with AI…'); setError(''); setHtml('')
    try {
      const resp = await fetch('/api/resume-build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          sections,
          format: fmt,
          apiKey,
          contact: contact
            ? {
                name: contact.name,
                dept: contact.dept,
                area: contact.area,
                researchSummary: contact.researchSummary,
                topicKeywords: contact.topicKeywords,
                recentPapers: contact.recentPapers,
              }
            : undefined,
        }),
      })
      const json = await resp.json()
      if (!resp.ok || json.error) throw new Error(json.error ?? 'Generation failed')
      setHtml(json.html)
    } catch (e: any) {
      setError(e.message ?? 'Generation failed — try again')
    } finally {
      setLoading(false); setLoadMsg('')
    }
  }

  // Pull whatever's currently in the editable iframe back into `html` so edits aren't lost
  function syncEditsFromIframe(): string {
    const doc = iframeRef.current?.contentDocument
    if (doc?.documentElement) {
      if (doc.body) doc.body.contentEditable = 'false' // don't bake the editable attribute into the export
      const latest = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML
      setHtml(latest)
      return latest
    }
    return html
  }

  function toggleEditing() {
    if (editing) {
      syncEditsFromIframe()
      setEditing(false)
    } else {
      setEditing(true)
    }
  }

  function handleIframeLoad() {
    const doc = iframeRef.current?.contentDocument
    if (doc?.body) doc.body.contentEditable = editing ? 'true' : 'false'
  }

  function downloadHtml() {
    const latest = editing ? syncEditsFromIframe() : html
    const blob = new Blob([latest], { type: 'text/html' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${sections.personal.name || 'resume'}.html`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function printResume() {
    const latest = editing ? syncEditsFromIframe() : html
    const win = window.open('', '_blank')
    if (!win) { alert('Allow pop-ups to print.'); return }
    win.document.write(latest)
    win.document.close()
    setTimeout(() => { win.focus(); win.print() }, 400)
  }

  // ── Shared styles ──
  const inputSt: React.CSSProperties = {
    width: '100%', border: '1px solid var(--line)', borderRadius: 8,
    padding: '9px 12px', fontFamily: body, fontSize: 13,
    background: 'var(--bg)', color: 'var(--ink)', outline: 'none', boxSizing: 'border-box',
  }
  const taSt: React.CSSProperties = { ...inputSt, resize: 'vertical', fontFamily: mono, fontSize: 12, lineHeight: 1.65 }
  const lbl: React.CSSProperties = { display: 'block', fontFamily: mono, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-muted)', marginBottom: 5 }
  const hint: React.CSSProperties = { fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)', background: 'var(--surface-alt)', border: '1px solid var(--line)', borderRadius: 6, padding: '8px 12px', lineHeight: 1.6, marginBottom: 4 }

  // ── Step renderers ──
  function renderSetup() {
    return (
      <div className="flex flex-col gap-6">
        {/* Mode */}
        <div>
          <div style={{ ...lbl, marginBottom: 10 }}>What would you like to do?</div>
          <div className="grid grid-cols-2 gap-3">
            {([
              ['fresh',  '✦', 'Build New Resume', 'Start from scratch — guided section by section'],
              ['update', '⟳', 'Update Existing',  'Upload your resume and let AI extract & improve it'],
            ] as [Mode, string, string, string][]).map(([val, icon, title, desc]) => (
              <button key={val} type="button" onClick={() => changeMode(val)} style={{
                padding: 16, borderRadius: 12, textAlign: 'left', cursor: 'pointer',
                border: `1.5px solid ${mode === val ? 'var(--accent)' : 'var(--line)'}`,
                background: mode === val ? 'rgba(47,224,138,0.1)' : 'var(--surface-alt)',
                boxShadow: mode === val ? '0 0 16px rgba(47,224,138,0.2)' : 'none',
                transition: 'all 0.15s',
              }}>
                <div style={{ fontSize: 22, marginBottom: 6 }}>{icon}</div>
                <div style={{ fontFamily: display, fontSize: 14, fontWeight: 600, color: mode === val ? 'var(--accent-bright)' : 'var(--ink)', marginBottom: 4 }}>{title}</div>
                <div style={{ fontFamily: body, fontSize: 12, color: 'var(--ink-soft)', lineHeight: 1.4 }}>{desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Format */}
        <div>
          <div style={{ ...lbl, marginBottom: 10 }}>Choose a template</div>
          <div className="grid grid-cols-2 gap-3">
            {([
              ['professional', '◻', 'ATS Professional', 'Serif font, black & white. Passes automated ATS scanners. Best for corporate & research roles.'],
              ['modern',       '◈', 'Modern Clean',     'Sans-serif with purple accents. Visual hierarchy. Best for tech, startups, and RA positions.'],
            ] as [ResumeFormat, string, string, string][]).map(([val, icon, title, desc]) => (
              <button key={val} type="button" onClick={() => setFmt(val)} style={{
                padding: 16, borderRadius: 12, textAlign: 'left', cursor: 'pointer',
                border: `1.5px solid ${fmt === val ? 'var(--gold)' : 'var(--line)'}`,
                background: fmt === val ? 'rgba(245,158,11,0.08)' : 'var(--surface-alt)',
                boxShadow: fmt === val ? '0 0 14px rgba(245,158,11,0.15)' : 'none',
                transition: 'all 0.15s',
              }}>
                <div style={{ fontSize: 20, marginBottom: 6 }}>{icon}</div>
                <div style={{ fontFamily: display, fontSize: 14, fontWeight: 600, color: fmt === val ? '#FCD34D' : 'var(--ink)', marginBottom: 4 }}>{title}</div>
                <div style={{ fontFamily: body, fontSize: 12, color: 'var(--ink-soft)', lineHeight: 1.4 }}>{desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  function renderImport() {
    return (
      <div className="flex flex-col gap-4">
        <p style={{ fontFamily: body, fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.6, margin: 0 }}>
          Upload your current resume (PDF or .txt). AI will extract every section so you can review and refine each part individually.
        </p>

        <div
          onClick={() => !loading && fileRef.current?.click()}
          onDragOver={e => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--accent)' }}
          onDragLeave={e => { e.currentTarget.style.borderColor = 'var(--line)' }}
          onDrop={e => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--line)'; const f = e.dataTransfer.files?.[0]; if (f) handleFile(f) }}
          style={{
            border: '2px dashed var(--line)', borderRadius: 12, padding: '44px 24px',
            textAlign: 'center', cursor: loading ? 'wait' : 'pointer',
            background: 'var(--surface-alt)', transition: 'border-color 0.15s',
          }}
        >
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 28, height: 28, border: '2.5px solid var(--line)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--accent-bright)' }}>{loadMsg}</div>
            </div>
          ) : (
            <>
              <div style={{ fontSize: 36, marginBottom: 10 }}>📄</div>
              <div style={{ fontFamily: display, fontSize: 15, fontWeight: 600, color: 'var(--ink)', marginBottom: 6 }}>Drop your resume here</div>
              <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginBottom: 16 }}>PDF or .txt · AI extracts all sections automatically</div>
              <div style={{ display: 'inline-block', padding: '8px 24px', borderRadius: 8, background: 'var(--accent)', color: '#fff', fontSize: 13, fontFamily: display, fontWeight: 600 }}>Browse file</div>
            </>
          )}
        </div>

        {error && <div style={{ color: 'var(--danger)', fontFamily: mono, fontSize: 12 }}>⚠ {error}</div>}

        <input ref={fileRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = '' }} />

        <button type="button" onClick={() => setStep(offset)} style={{ alignSelf: 'flex-start', fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
          Skip — fill sections manually →
        </button>
      </div>
    )
  }

  function renderPart1() {
    const p = sections.personal
    const fields: [keyof Personal, string, string][] = [
      ['name', 'Full Name', 'Jane Smith'],
      ['email', 'Email', 'jane@northeastern.edu'],
      ['phone', 'Phone', '+1 (617) 555-0123'],
      ['location', 'Location', 'Boston, MA'],
      ['linkedin', 'LinkedIn', 'linkedin.com/in/janesmith'],
      ['github', 'GitHub', 'github.com/janesmith'],
    ]
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ borderBottom: '1px solid var(--line)', paddingBottom: 18 }}>
          <div style={{ ...lbl, marginBottom: 12 }}>Contact Information</div>
          <div className="grid grid-cols-2 gap-3">
            {fields.map(([key, label, ph]) => (
              <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={lbl}>{label}</label>
                <input type="text" value={p[key]} onChange={e => setP(key, e.target.value)} placeholder={ph} style={inputSt} />
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={lbl}>Professional Summary</label>
          <div style={hint}>2–3 sentences: who you are, your expertise, and what you're seeking.</div>
          <textarea value={sections.summary} onChange={e => set('summary', e.target.value)} rows={5}
            placeholder="MS Computer Science student at Northeastern University specializing in machine learning and distributed systems. 2+ years of experience through industry co-ops. Seeking TA/RA positions to contribute to NLP and systems research."
            style={taSt} />
        </div>
      </div>
    )
  }

  function renderPart2() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={hint}>
          Format each degree as:<br />
          <span style={{ color: 'var(--accent-bright)' }}>INSTITUTION | Degree | Start – End</span><br />
          <span style={{ color: 'var(--ink-soft)' }}>Location | GPA: X.X (optional)</span><br />
          <span style={{ color: 'var(--ink-soft)' }}>- Relevant coursework, thesis, or awards</span><br />
          <span style={{ color: 'var(--ink-muted)' }}>(blank line between degrees)</span>
        </div>
        <label style={lbl}>Education</label>
        <textarea value={sections.education} onChange={e => set('education', e.target.value)} rows={12}
          placeholder={`Northeastern University | MS Computer Science | Sep 2024 – May 2026\nBoston, MA | GPA: 3.9\n- Coursework: Machine Learning, Distributed Systems, NLP, Algorithms\n- Khoury College Graduate Merit Award\n\nAnna University | BE Computer Engineering | Aug 2018 – May 2022\nChennai, India | GPA: 8.7/10`}
          style={taSt} />
      </div>
    )
  }

  function renderPart3() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={hint}>
          Format each role as:<br />
          <span style={{ color: 'var(--accent-bright)' }}>COMPANY | Role | Location | Start – End</span><br />
          <span style={{ color: 'var(--ink-soft)' }}>- Achievement with measurable impact (numbers, %)</span><br />
          <span style={{ color: 'var(--ink-muted)' }}>(blank line between roles)</span>
        </div>
        <label style={lbl}>Work Experience</label>
        <textarea value={sections.experience} onChange={e => set('experience', e.target.value)} rows={14}
          placeholder={`Google | Software Engineer Intern | Sunnyvale, CA | Jun 2023 – Aug 2023\n- Reduced API latency by 30% via Redis caching, serving 50K req/s\n- Shipped new feature adopted by 2M+ users, in collaboration with 6 engineers\n\nAmazon | SDE Intern | Seattle, WA | Jan 2023 – Apr 2023\n- Built inventory sync microservice across 12 fulfillment centers\n- Improved batch throughput 45% using parallelization and async queuing`}
          style={taSt} />
      </div>
    )
  }

  function renderPart4() {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={hint}>
            Format projects like roles:<br />
            <span style={{ color: 'var(--accent-bright)' }}>PROJECT NAME | Tech Stack | Year</span>
          </div>
          <label style={lbl}>Projects</label>
          <textarea value={sections.projects} onChange={e => set('projects', e.target.value)} rows={7}
            placeholder={`TraceOp | Next.js, TypeScript, Anthropic API | 2024\n- AI-powered TA/RA tracker for Northeastern students with smart paste and GitHub cross-verification\n- Deployed on Vercel; handles resume extraction and personalized email drafting`}
            style={taSt} />
        </div>
        <div>
          <label style={lbl}>Technical Skills</label>
          <textarea value={sections.skills} onChange={e => set('skills', e.target.value)} rows={4}
            placeholder={`Languages: Python, TypeScript, Java, Go, SQL\nFrameworks: Next.js, PyTorch, FastAPI, Spring Boot\nTools: Docker, Kubernetes, Git, AWS, PostgreSQL, Redis`}
            style={taSt} />
        </div>
        <div>
          <label style={lbl}>Additional — Certifications, Awards, Publications (optional)</label>
          <textarea value={sections.additional} onChange={e => set('additional', e.target.value)} rows={3}
            placeholder={`AWS Certified Solutions Architect — Associate (2024)\nDean's Merit Scholarship, Northeastern University (2024–2026)`}
            style={taSt} />
        </div>
      </div>
    )
  }

  function renderPreview() {
    if (!html) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, minHeight: 280 }}>
          {loading ? (
            <>
              <div style={{ width: 36, height: 36, border: '2.5px solid var(--line)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--accent-bright)' }}>{loadMsg}</div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 40 }}>📋</div>
              <div style={{ fontFamily: display, fontSize: 16, fontWeight: 600, color: 'var(--ink)', textAlign: 'center' }}>
                Ready to generate your {fmt === 'professional' ? 'ATS Professional' : 'Modern Clean'} resume
              </div>
              <div style={{ fontFamily: body, fontSize: 13, color: 'var(--ink-soft)', textAlign: 'center', maxWidth: 320, lineHeight: 1.5 }}>
                Claude will format all 4 sections into a polished, print-ready resume document.
              </div>
              {error && <div style={{ color: 'var(--danger)', fontFamily: mono, fontSize: 12, textAlign: 'center' }}>⚠ {error}</div>}
              <button type="button" onClick={generateResume} style={{
                padding: '12px 36px', borderRadius: 10,
                background: 'linear-gradient(135deg, var(--accent) 0%, var(--gold) 100%)',
                color: '#fff', fontFamily: display, fontSize: 14, fontWeight: 700, border: 'none', cursor: 'pointer',
                boxShadow: '0 0 20px rgba(47,224,138,0.3)',
              }}>
                Generate Resume →
              </button>
            </>
          )}
        </div>
      )
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={printResume} style={{ padding: '9px 20px', borderRadius: 8, background: 'linear-gradient(135deg, var(--accent), var(--gold))', color: '#fff', fontFamily: display, fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer' }}>
            🖨 Print / Save PDF
          </button>
          <button type="button" onClick={downloadHtml} style={{ padding: '9px 20px', borderRadius: 8, background: 'var(--surface-alt)', color: 'var(--ink)', fontFamily: display, fontSize: 13, fontWeight: 600, border: '1px solid var(--line)', cursor: 'pointer' }}>
            ⬇ Download HTML
          </button>
          <button type="button" onClick={toggleEditing} style={{
            padding: '9px 20px', borderRadius: 8,
            background: editing ? 'var(--done-soft)' : 'var(--surface-alt)',
            color: editing ? 'var(--done)' : 'var(--ink)',
            fontFamily: display, fontSize: 13, fontWeight: 600,
            border: `1px solid ${editing ? 'var(--done)' : 'var(--line)'}`, cursor: 'pointer',
          }}>
            {editing ? '✓ Done Editing' : '✎ Edit by Hand'}
          </button>
          <button type="button" onClick={() => { setHtml(''); setEditing(false); setError('') }} style={{ padding: '9px 20px', borderRadius: 8, background: 'var(--surface-alt)', color: 'var(--ink-muted)', fontFamily: mono, fontSize: 11, border: '1px solid var(--line)', cursor: 'pointer' }}>
            ↺ Regenerate
          </button>
        </div>
        <div style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)' }}>
          {editing
            ? 'Click directly into any text below to edit it. Click "Done Editing" when finished, before printing or downloading.'
            : 'Tip: use "Print / Save PDF" → in the print dialog, choose "Save as PDF" for a clean download. Use "Edit by Hand" to tweak wording or fix anything before exporting.'}
        </div>
        <div style={{ border: `1px solid ${editing ? 'var(--done)' : 'var(--line)'}`, borderRadius: 10, overflow: 'hidden' }}>
          <iframe
            ref={iframeRef}
            key={html}
            srcDoc={html}
            onLoad={handleIframeLoad}
            style={{ width: '100%', height: 520, border: 'none', background: '#fff' }}
            title="Resume Preview"
          />
        </div>
      </div>
    )
  }

  function renderContent() {
    if (step === 0) return renderSetup()
    if (isImportStep) return renderImport()
    if (partIndex === 0) return renderPart1()
    if (partIndex === 1) return renderPart2()
    if (partIndex === 2) return renderPart3()
    if (partIndex === 3) return renderPart4()
    return renderPreview()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(7,7,15,0.88)', backdropFilter: 'blur(6px)' }}>
      <div style={{
        width: '100%', maxWidth: 700, maxHeight: '92vh',
        background: 'var(--surface)', borderRadius: 20,
        border: '1px solid var(--line-strong)',
        boxShadow: 'var(--shadow-lg)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>

        {/* Header */}
        <div style={{ padding: '20px 24px 14px', borderBottom: '1px solid var(--line)', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <div>
              <div style={{ fontFamily: mono, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-muted)', marginBottom: 3 }}>
                Resume Builder
              </div>
              <div style={{ fontFamily: display, fontSize: 17, fontWeight: 700, color: 'var(--ink)', letterSpacing: '-0.01em' }}>
                {stepTitle}
              </div>
            </div>
            <button type="button" onClick={onClose} style={{ width: 30, height: 30, borderRadius: '50%', border: '1px solid var(--line)', background: 'var(--surface-alt)', color: 'var(--ink-soft)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
              ×
            </button>
          </div>

          {/* Progress bar segments */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
            {steps.map((_, i) => (
              <div key={i} style={{
                flex: 1, height: 3, borderRadius: 2,
                background: i < step ? 'var(--accent)' : i === step ? 'var(--accent-bright)' : 'var(--surface-alt)',
                transition: 'background 0.25s',
              }} />
            ))}
          </div>
          <div style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)' }}>
            Step {step + 1} of {totalSteps} · {steps[step]}
          </div>
        </div>

        {/* Tailoring banner */}
        {contact && (
          <div style={{
            margin: '0 24px', marginTop: 14, padding: '8px 12px', borderRadius: 8,
            background: 'rgba(47,224,138,0.1)', border: '1px solid rgba(47,224,138,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexShrink: 0,
          }}>
            <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--accent-bright)' }}>
              🎯 Tailoring summary for Prof. {contact.name || '(unnamed)'}
            </span>
            {onClearContact && (
              <button type="button" onClick={onClearContact} style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: mono, fontSize: 11 }}>
                ✕ remove
              </button>
            )}
          </div>
        )}

        {/* Scrollable content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {renderContent()}
        </div>

        {/* Footer nav */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <button type="button" onClick={goBack} disabled={step === 0} style={{
            padding: '9px 22px', borderRadius: 8, border: '1px solid var(--line)',
            background: 'var(--surface-alt)', color: 'var(--ink)', fontFamily: display, fontSize: 13,
            cursor: step === 0 ? 'default' : 'pointer', opacity: step === 0 ? 0.35 : 1,
          }}>
            ← Back
          </button>

          {!isPreview && (
            <button type="button" onClick={goNext} disabled={loading} style={{
              padding: '9px 26px', borderRadius: 8, border: 'none',
              background: 'linear-gradient(135deg, var(--accent) 0%, var(--gold) 100%)',
              color: '#fff', fontFamily: display, fontSize: 13, fontWeight: 600,
              cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.6 : 1,
            }}>
              {step === 0 ? (mode === 'fresh' ? 'Start Building →' : 'Continue →') : 'Next →'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
