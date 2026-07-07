'use client'

import { useState } from 'react'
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

  if (!isOpen) return null

  function set<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const hasKey = form.apiKey.trim().startsWith('sk-ant-')
  const keyStatus = form.apiKey.trim()
    ? hasKey ? '✓ Valid key format' : '⚠ Should start with sk-ant-'
    : ''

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
          <h2
            className="text-xl font-bold"
            style={{ fontFamily: 'var(--font-space-grotesk)', color: 'var(--ink)' }}
          >
            Your Profile
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--ink-soft)', lineHeight: 1.6 }}>
            VelEye uses this to personalize AI emails, research briefs, and interview prep.
            Your data stays in your browser — never on a server.
          </p>
        </div>

        <div className="px-6 py-5 flex flex-col gap-4">
          {/* ── API Key — most important field ── */}
          <div
            className="rounded-xl p-4 flex flex-col gap-3"
            style={{ background: 'var(--ink)', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <div className="flex items-center gap-2">
              <span style={{ fontSize: 16 }}>🔑</span>
              <div>
                <div
                  className="font-semibold text-sm"
                  style={{ color: '#FECBA1', fontFamily: 'var(--font-space-grotesk)' }}
                >
                  Anthropic API Key
                </div>
                <div style={{ color: 'rgba(237,237,228,0.55)', fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)' }}>
                  Required for all AI features — stored locally in your browser only
                </div>
              </div>
            </div>

            <div className="flex gap-2">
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
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid rgba(237,237,228,0.15)',
                  background: 'rgba(237,237,228,0.07)',
                  color: 'rgba(237,237,228,0.6)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '12px',
                  whiteSpace: 'nowrap',
                }}
              >
                {showKey ? 'Hide' : 'Show'}
              </button>
            </div>

            {keyStatus && (
              <div
                style={{
                  fontSize: '11px',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  color: hasKey ? '#6EE7B7' : '#FCA5A5',
                }}
              >
                {keyStatus}
              </div>
            )}

            <div style={{ fontSize: '11px', color: 'rgba(237,237,228,0.4)', fontFamily: 'var(--font-ibm-plex-mono)', lineHeight: 1.6 }}>
              Get a free key at{' '}
              <span style={{ color: '#FECBA1' }}>console.anthropic.com</span>
              {' '}→ API Keys. Free tier gives $5 credit.
            </div>
          </div>

          {/* ── Profile fields ── */}
          {PROFILE_FIELDS.map(f => (
            <div key={f.key}>
              <label
                className="block text-xs uppercase tracking-widest mb-1.5"
                style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)' }}
              >
                {f.label}
              </label>
              {f.multiline ? (
                <textarea
                  value={form[f.key] as string}
                  onChange={e => set(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  rows={3}
                  style={{ ...inputBase, resize: 'vertical' }}
                />
              ) : (
                <input
                  type="text"
                  value={form[f.key] as string}
                  onChange={e => set(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  style={inputBase}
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
            className="px-6 py-2.5 rounded-xl text-sm font-semibold transition-opacity"
            style={{
              background: 'var(--ink)',
              color: 'var(--bg)',
              fontFamily: 'var(--font-space-grotesk)',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Save &amp; Start Tracking
          </button>
        </div>
      </div>
    </div>
  )
}
