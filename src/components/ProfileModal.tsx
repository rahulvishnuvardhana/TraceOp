'use client'

import { useState, useRef } from 'react'
import type { UserProfile } from '@/lib/types'

interface Props {
  isOpen: boolean
  profile: UserProfile
  onSave: (profile: UserProfile) => void
}

const inputBase: React.CSSProperties = {
  width: '100%',
  border: '1px solid var(--line)',
  borderRadius: '8px',
  padding: '8px 10px',
  fontFamily: 'var(--font-inter), Inter, sans-serif',
  fontSize: '13px',
  background: 'var(--bg)',
  color: 'var(--ink)',
  outline: 'none',
}

type ExtractStatus = 'idle' | 'reading' | 'extracting' | 'done' | 'error'

interface ExtractResult {
  name: string | null
  program: string | null
  skills: string | null
  researchInterests: string | null
  coursework: string | null
  githubUrl: string | null
  resumeHighlights: string | null
}

const PROFILE_FIELDS: {
  key: keyof Omit<UserProfile, 'apiKey'>
  label: string
  placeholder: string
  multiline?: boolean
}[] = [
  { key: 'name', label: 'Your Name', placeholder: 'e.g. Rahul V.' },
  { key: 'program', label: 'Program & School', placeholder: 'e.g. MS CS, Northeastern COE — Fall 2025' },
  { key: 'skills', label: 'Technical Skills', placeholder: 'e.g. Python, PyTorch, SQL, NLP' },
  { key: 'researchInterests', label: 'Research Interests', placeholder: 'e.g. ML systems, distributed computing' },
  { key: 'coursework', label: 'Relevant Coursework', placeholder: 'e.g. ML, Algorithms, NLP, OS' },
  { key: 'githubUrl', label: 'GitHub URL', placeholder: 'https://github.com/you' },
  {
    key: 'resumeHighlights',
    label: 'Resume Highlights',
    placeholder: 'Key projects, TA experience, research, publications — AI uses this for personalized outreach',
    multiline: true,
  },
  {
    key: 'extraContext',
    label: 'Extra Context for AI (optional)',
    placeholder: 'Visa situation, TA vs RA preference, target labs, start date…',
    multiline: true,
  },
]

export default function ProfileModal({ isOpen, profile, onSave }: Props) {
  const [form, setForm] = useState<UserProfile>(profile)
  const [showKey, setShowKey] = useState(false)
  const [extractStatus, setExtractStatus] = useState<ExtractStatus>('idle')
  const [extractMsg, setExtractMsg] = useState('')
  const [filledFields, setFilledFields] = useState<string[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  function set<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  // ── Resume extraction ──────────────────────────────────────
  async function processFile(file: File) {
    const allowed = ['application/pdf', 'text/plain']
    if (!allowed.includes(file.type) && !file.name.endsWith('.txt')) {
      setExtractStatus('error')
      setExtractMsg('Please upload a PDF or .txt resume file.')
      return
    }

    const apiKey = form.apiKey.trim() || ''
    if (!apiKey) {
      setExtractStatus('error')
      setExtractMsg('Add your Anthropic API key first so TraceOp can read the resume.')
      return
    }

    setExtractStatus('reading')
    setExtractMsg('Reading file…')
    setFilledFields([])

    // Read file as base64
    const fileData = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const result = reader.result as string
        // Remove the data URL prefix (data:...;base64,)
        resolve(result.split(',')[1])
      }
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

    setExtractStatus('extracting')
    setExtractMsg('Extracting profile from resume…')

    try {
      const res = await fetch('/api/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileData,
          fileType: file.type || 'text/plain',
          apiKey,
        }),
      })

      const json = await res.json()
      if (!res.ok || json.error) {
        setExtractStatus('error')
        setExtractMsg(json.error ?? 'Extraction failed — please try again.')
        return
      }

      const extracted: ExtractResult = json.extracted
      const filled: string[] = []

      // Auto-fill only non-null fields — map extract keys to profile keys (string fields only)
      type StringProfileKey = 'name' | 'program' | 'skills' | 'researchInterests' | 'coursework' | 'githubUrl' | 'resumeHighlights' | 'extraContext'
      const mapping: Array<[keyof ExtractResult, StringProfileKey]> = [
        ['name', 'name'],
        ['program', 'program'],
        ['skills', 'skills'],
        ['researchInterests', 'researchInterests'],
        ['coursework', 'coursework'],
        ['githubUrl', 'githubUrl'],
        ['resumeHighlights', 'resumeHighlights'],
      ]

      setForm(prev => {
        const next = { ...prev }
        for (const [extractKey, profileKey] of mapping) {
          const val = extracted[extractKey]
          if (val && typeof val === 'string' && val.trim()) {
            next[profileKey] = val.trim()
            filled.push(PROFILE_FIELDS.find(f => f.key === profileKey)?.label ?? profileKey)
          }
        }
        return next
      })

      setFilledFields(filled)
      setExtractStatus('done')
      setExtractMsg(
        filled.length > 0
          ? `Filled ${filled.length} field${filled.length > 1 ? 's' : ''} from your resume.`
          : 'Resume read, but no fields could be confidently extracted.',
      )
    } catch (e) {
      setExtractStatus('error')
      setExtractMsg((e as Error).message ?? 'Network error — please try again.')
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) processFile(file)
    e.target.value = '' // reset so same file can be re-selected
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) processFile(file)
  }

  const hasKey = form.apiKey.trim().startsWith('sk-ant-')
  const keyHint = form.apiKey.trim()
    ? hasKey ? '✓ Valid key format' : '⚠ Should start with sk-ant-'
    : ''

  const statusIcon: Record<ExtractStatus, string> = {
    idle: '📄', reading: '⏳', extracting: '🔍', done: '✓', error: '⚠',
  }
  const statusColor: Record<ExtractStatus, string> = {
    idle: 'var(--ink-soft)', reading: 'var(--ink-soft)',
    extracting: 'var(--s-emailed)', done: 'var(--done)', error: 'var(--danger)',
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(20,28,39,0.6)', backdropFilter: 'blur(4px)' }}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl fade-in"
        style={{ background: 'var(--surface)', boxShadow: 'var(--shadow-lg)' }}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4" style={{ borderBottom: '1px solid var(--line)' }}>
          <div
            className="text-xs uppercase tracking-widest mb-1"
            style={{ color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)' }}
          >
            One-time setup
          </div>
          <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-space-grotesk)', color: 'var(--ink)' }}>
            Your Profile
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--ink-soft)', lineHeight: 1.6 }}>
            TraceOp uses this to personalize AI emails, research briefs, and interview prep.
            Your data stays in your browser — never on a server.
          </p>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">

          {/* ── API Key ── */}
          <div
            className="rounded-xl p-4 flex flex-col gap-3"
            style={{ background: '#0D0B1E', border: '1px solid rgba(47,224,138,0.30)' }}
          >
            <div className="flex items-center gap-2">
              <span style={{ fontSize: 16 }}>🔑</span>
              <div>
                <div className="font-semibold text-sm" style={{ color: '#FECBA1', fontFamily: 'var(--font-space-grotesk)' }}>
                  Anthropic API Key
                </div>
                <div style={{ color: 'rgba(237,237,228,0.55)', fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)' }}>
                  Needed for AI features — pitch/email drafting, research briefs, resume building, and pulling structured info out of a Smart Paste. Fetching the page itself works without a key. Stored in your browser only.
                </div>
              </div>
            </div>

            <form className="flex gap-2" onSubmit={e => e.preventDefault()}>
              <input
                type={showKey ? 'text' : 'password'}
                value={form.apiKey}
                onChange={e => set('apiKey', e.target.value)}
                placeholder="sk-ant-api03-..."
                style={{
                  ...inputBase,
                  background: 'rgba(237,237,228,0.07)',
                  border: '1px solid rgba(237,237,228,0.15)',
                  color: '#EDEDE4',
                  flex: 1,
                }}
              />
              <button
                type="button"
                onClick={() => setShowKey(p => !p)}
                style={{
                  padding: '8px 12px', borderRadius: 8,
                  border: '1px solid rgba(237,237,228,0.15)',
                  background: 'rgba(237,237,228,0.07)',
                  color: 'rgba(237,237,228,0.6)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '12px', whiteSpace: 'nowrap',
                }}
              >
                {showKey ? 'Hide' : 'Show'}
              </button>
            </form>

            {keyHint && (
              <div style={{ fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)', color: hasKey ? '#6EE7B7' : '#FCA5A5' }}>
                {keyHint}
              </div>
            )}

            <div style={{ fontSize: '11px', color: 'rgba(237,237,228,0.4)', fontFamily: 'var(--font-ibm-plex-mono)', lineHeight: 1.6 }}>
              Get a free key at <span style={{ color: '#FECBA1' }}>console.anthropic.com</span> → API Keys. Free tier gives $5 credit.
            </div>
          </div>

          {/* ── Resume Upload ── */}
          <div>
            <div
              className="text-xs uppercase tracking-widest mb-2"
              style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)' }}
            >
              Upload Resume <span style={{ textTransform: 'none', opacity: 0.6 }}>(optional — auto-fills your profile)</span>
            </div>

            <div
              onClick={() => fileRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setIsDragOver(true) }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className="rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors"
              style={{
                border: `2px dashed ${isDragOver ? 'var(--accent)' : 'var(--line)'}`,
                background: isDragOver ? 'var(--accent-soft)' : 'var(--bg)',
                padding: '20px 16px',
                transition: 'border-color 0.15s, background 0.15s',
              }}
            >
              {extractStatus === 'idle' ? (
                <>
                  <span style={{ fontSize: 28 }}>📄</span>
                  <div className="text-center">
                    <div className="text-sm font-medium" style={{ color: 'var(--ink)', fontFamily: 'var(--font-space-grotesk)' }}>
                      Drop your resume here
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)', marginTop: 2 }}>
                      PDF or .txt · TraceOp AI extracts your details automatically
                    </div>
                  </div>
                  <div
                    className="rounded-lg px-4 py-1.5 text-xs font-medium"
                    style={{ background: 'var(--accent)', color: '#fff', fontFamily: 'var(--font-space-grotesk)' }}
                  >
                    Browse file
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 w-full">
                  <span style={{ fontSize: 24 }}>{statusIcon[extractStatus]}</span>
                  <div
                    className="text-sm font-medium text-center"
                    style={{ color: statusColor[extractStatus], fontFamily: 'var(--font-space-grotesk)' }}
                  >
                    {extractMsg}
                  </div>

                  {/* Fields filled list */}
                  {extractStatus === 'done' && filledFields.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 justify-center mt-1">
                      {filledFields.map(f => (
                        <span
                          key={f}
                          className="rounded-full px-2 py-0.5"
                          style={{ background: 'var(--done-soft)', color: 'var(--done)', fontSize: '10px', fontFamily: 'var(--font-ibm-plex-mono)' }}
                        >
                          ✓ {f}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Try again */}
                  {(extractStatus === 'done' || extractStatus === 'error') && (
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setExtractStatus('idle'); setExtractMsg(''); setFilledFields([]) }}
                      style={{ fontSize: '11px', color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      Upload a different file
                    </button>
                  )}

                  {/* Spinner */}
                  {(extractStatus === 'reading' || extractStatus === 'extracting') && (
                    <div
                      style={{
                        width: 20, height: 20, border: '2px solid var(--line)',
                        borderTopColor: 'var(--accent)', borderRadius: '50%',
                        animation: 'spin 0.7s linear infinite',
                      }}
                    />
                  )}
                </div>
              )}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>

          {/* ── Profile fields ── */}
          <div
            className="text-xs uppercase tracking-widest"
            style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)', marginBottom: -8 }}
          >
            Profile fields
            {filledFields.length > 0 && (
              <span style={{ marginLeft: 8, color: 'var(--done)', textTransform: 'none', fontWeight: 400 }}>
                — {filledFields.length} auto-filled from resume
              </span>
            )}
          </div>

          <div>
            <label
              className="block text-xs uppercase tracking-widest mb-1.5"
              style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)' }}
            >
              Follow-up reminder threshold (days)
            </label>
            <input
              type="number"
              min={1}
              value={form.followUpThresholdDays ?? 7}
              onChange={e => set('followUpThresholdDays', Math.max(1, Number(e.target.value) || 7))}
              style={inputBase}
            />
          </div>

          {PROFILE_FIELDS.map(f => (
            <div key={f.key}>
              <label
                className="block text-xs uppercase tracking-widest mb-1.5"
                style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)' }}
              >
                {f.label}
                {filledFields.includes(f.label) && (
                  <span style={{ marginLeft: 6, color: 'var(--done)', textTransform: 'none', fontWeight: 400, fontSize: '10px' }}>
                    ✓ from resume
                  </span>
                )}
              </label>
              {f.multiline ? (
                <textarea
                  value={form[f.key] as string}
                  onChange={e => set(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  rows={3}
                  style={{
                    ...inputBase,
                    resize: 'vertical',
                    borderColor: filledFields.includes(f.label) ? 'var(--done)' : 'var(--line)',
                    boxShadow: filledFields.includes(f.label) ? '0 0 0 2px var(--done-soft)' : 'none',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                  }}
                />
              ) : (
                <input
                  type="text"
                  value={form[f.key] as string}
                  onChange={e => set(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  style={{
                    ...inputBase,
                    borderColor: filledFields.includes(f.label) ? 'var(--done)' : 'var(--line)',
                    boxShadow: filledFields.includes(f.label) ? '0 0 0 2px var(--done-soft)' : 'none',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className="flex justify-between items-center gap-3 px-6 py-4"
          style={{ borderTop: '1px solid var(--line)' }}
        >
          <div style={{ fontSize: '11px', color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)' }}>
            🔒 All data saved to your browser only
          </div>
          <button
            type="button"
            onClick={() => onSave(form)}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold"
            style={{
              background: 'linear-gradient(135deg, var(--accent) 0%, var(--gold) 100%)',
              color: '#fff',
              fontFamily: 'var(--font-space-grotesk)', border: 'none', cursor: 'pointer',
            }}
          >
            Save &amp; Start Tracking
          </button>
        </div>
      </div>
    </div>
  )
}
