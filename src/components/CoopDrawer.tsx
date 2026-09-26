'use client'

import { useState, useEffect, useRef } from 'react'
import type { CoopJob, UserProfile } from '@/lib/types'
import { formatOutput } from '@/lib/formatOutput'
import { loadUserMemoryBlock } from '@/lib/memory'
import { outlookWebComposeUrl, mailtoUrl } from '@/lib/outlook'

export type CoopMode = 'coop' | 'coop_pitch' | 'coop_resume'

const TABS: { mode: CoopMode; label: string }[] = [
  { mode: 'coop', label: 'Assessment' },
  { mode: 'coop_pitch', label: 'Pitch' },
  { mode: 'coop_resume', label: 'Tailor Resume' },
]
const CTA: Record<CoopMode, string> = {
  coop: 'Assess My Fit',
  coop_pitch: 'Draft Pitch',
  coop_resume: 'Tailor Resume',
}

interface Props {
  isOpen: boolean
  job: CoopJob | null
  profile: UserProfile
  initialMode: CoopMode
  onClose: () => void
  onSave: (patch: Partial<CoopJob>) => void
}

export default function CoopDrawer({ isOpen, job, profile, initialMode, onClose, onSave }: Props) {
  const [mode, setMode] = useState<CoopMode>(initialMode)
  const [output, setOutput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [hmEmail, setHmEmail] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const outRef = useRef<HTMLDivElement>(null)

  useEffect(() => { setMode(initialMode) }, [initialMode, job?.id])

  useEffect(() => {
    if (!job) return
    const cached = mode === 'coop' ? job.assessment : mode === 'coop_pitch' ? job.pitch : job.resumeAdvice
    setOutput(cached || '')
    setError(null)
  }, [mode, job])

  useEffect(() => { if (outRef.current) outRef.current.scrollTop = outRef.current.scrollHeight }, [output])
  useEffect(() => { if (!isOpen) abortRef.current?.abort() }, [isOpen])

  async function generate() {
    if (!job) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setOutput(''); setError(null); setIsStreaming(true)
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, job, profile, memory: loadUserMemoryBlock(`${job?.title ?? ''} ${job?.company ?? ''} ${job?.requiredSkills ?? ''} ${mode}`) }),
        signal: controller.signal,
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        setError(j.error ?? `Server error ${res.status}`)
        return
      }
      const reader = res.body!.getReader()
      const dec = new TextDecoder()
      let acc = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        acc += dec.decode(value, { stream: true })
        setOutput(acc)
      }
      const patch = mode === 'coop' ? { assessment: acc } : mode === 'coop_pitch' ? { pitch: acc } : { resumeAdvice: acc }
      onSave(patch)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message || 'Request failed')
    } finally {
      setIsStreaming(false)
    }
  }

  function copy() {
    navigator.clipboard.writeText(output).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })
  }

  if (!isOpen || !job) return null

  const subject = `${job.title || 'Co-op'} — ${profile.name || 'Application'}`
  const showSend = mode === 'coop_pitch' && !!output && !isStreaming && !!hmEmail.trim()
  const mono = 'var(--font-ibm-plex-mono)'

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 60 }} />
      <div
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0, width: 'min(560px, 100vw)', zIndex: 61,
          background: 'var(--surface)', borderLeft: '1px solid var(--line)', display: 'flex', flexDirection: 'column',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.5)',
        }}
      >
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 16, fontWeight: 700, color: 'var(--ink)' }}>
              {job.title || 'Untitled role'}
            </div>
            <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', marginTop: 2 }}>
              {[job.company, job.location].filter(Boolean).join(' · ') || 'Company —'}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', fontSize: 26, lineHeight: 1, cursor: 'pointer' }}>×</button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, padding: '10px 16px', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
          {TABS.map(t => (
            <button
              key={t.mode}
              onClick={() => setMode(t.mode)}
              style={{
                padding: '6px 12px', borderRadius: 8, fontFamily: mono, fontSize: 12, cursor: 'pointer',
                border: '1px solid ' + (mode === t.mode ? 'var(--accent)' : 'var(--line)'),
                background: mode === t.mode ? 'var(--accent-soft)' : 'transparent',
                color: mode === t.mode ? 'var(--accent-bright)' : 'var(--ink-soft)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Pitch: optional hiring-manager email (only if the user actually found one) */}
        {mode === 'coop_pitch' && (
          <div style={{ padding: '10px 20px 0' }}>
            <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: mono, color: 'var(--ink-soft)', marginBottom: 4 }}>
              Hiring-manager email — optional (only if you found a real one)
            </div>
            <input
              value={hmEmail}
              onChange={e => setHmEmail(e.target.value)}
              placeholder="name@company.com"
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 13 }}
            />
          </div>
        )}

        {/* Output */}
        <div ref={outRef} style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
          {!output && !isStreaming && !error && (
            <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-soft)' }}>
              {job.jobDescription
                ? `Click "${CTA[mode]}" to generate.`
                : 'Paste the job description into this role first (edit the card), then generate.'}
            </div>
          )}
          {isStreaming && !output && <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-soft)' }} className="animate-pulse">Generating…</div>}
          {error && <div style={{ padding: 12, borderRadius: 8, background: '#EBD3D3', color: 'var(--danger)', fontSize: 13 }}>{error}</div>}
          {output && <div className="ai-output" style={{ color: 'var(--ink)', fontSize: 14 }} dangerouslySetInnerHTML={{ __html: formatOutput(output) }} />}
        </div>

        {/* Send via Outlook — pitch only, when an email was provided */}
        {showSend && (
          <div style={{ padding: '12px 20px', borderTop: '1px solid var(--line)', background: 'var(--surface-alt)', display: 'flex', gap: 8 }}>
            <a
              href={outlookWebComposeUrl(hmEmail.trim(), subject, output)}
              target="_blank" rel="noreferrer"
              style={{ flex: 1, textAlign: 'center', padding: '10px', borderRadius: 8, background: 'var(--accent)', color: '#fff', fontFamily: 'var(--font-space-grotesk)', fontSize: 13, fontWeight: 500, textDecoration: 'none' }}
            >
              ✉ Send via Outlook
            </a>
            <a
              href={mailtoUrl(hmEmail.trim(), subject, output)}
              style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12, textDecoration: 'none' }}
              title="Open in your default mail app"
            >
              Mail app
            </a>
          </div>
        )}

        {/* Footer */}
        <div style={{ display: 'flex', gap: 10, padding: '14px 20px', borderTop: '1px solid var(--line)' }}>
          <button
            onClick={generate}
            disabled={isStreaming || !job.jobDescription}
            style={{ flex: 1, padding: '10px', borderRadius: 8, background: 'var(--ink)', color: 'var(--bg)', fontFamily: 'var(--font-space-grotesk)', fontSize: 14, fontWeight: 500, border: 'none', cursor: isStreaming || !job.jobDescription ? 'default' : 'pointer', opacity: isStreaming || !job.jobDescription ? 0.4 : 1 }}
          >
            {isStreaming ? 'Generating…' : CTA[mode]}
          </button>
          {output && !isStreaming && (
            <button onClick={copy} style={{ padding: '10px 16px', borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: mono, fontSize: 12, cursor: 'pointer' }}>
              {copied ? 'Copied!' : 'Copy'}
            </button>
          )}
          {isStreaming && (
            <button onClick={() => abortRef.current?.abort()} style={{ padding: '10px 16px', borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--danger)', fontFamily: mono, fontSize: 12, cursor: 'pointer' }}>Stop</button>
          )}
        </div>
      </div>
    </>
  )
}
