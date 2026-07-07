'use client'

import { useState, useEffect, useRef } from 'react'
import type { AIMode, AIContext, UserProfile } from '@/lib/types'
import { appendLog } from '@/lib/log'

const TABS: { mode: AIMode; label: string; needsContact: boolean }[] = [
  { mode: 'research', label: 'Research', needsContact: true },
  { mode: 'email', label: 'Email Draft', needsContact: true },
  { mode: 'interview', label: 'Interview Prep', needsContact: true },
  { mode: 'coach', label: 'Task Coach', needsContact: false },
  { mode: 'resume', label: 'Resume', needsContact: false },
]

const CTA: Record<AIMode, string> = {
  research: 'Generate Research Brief',
  email: 'Draft Email',
  interview: 'Prepare Me',
  coach: 'Get Coaching',
  resume: 'Tailor Resume',
}

interface Props {
  isOpen: boolean
  onClose: () => void
  aiContext: AIContext | null
  profile: UserProfile
}

export default function AIDrawer({ isOpen, onClose, aiContext, profile }: Props) {
  const [activeMode, setActiveMode] = useState<AIMode>('research')
  const [output, setOutput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const outputRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Sync active mode when context changes
  useEffect(() => {
    if (aiContext) {
      setActiveMode(aiContext.mode)
      setOutput('')
      setError(null)
    }
  }, [aiContext])

  // Auto-scroll output
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [output])

  // Abort on close
  useEffect(() => {
    if (!isOpen) {
      abortRef.current?.abort()
    }
  }, [isOpen])

  async function generate() {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setOutput('')
    setError(null)
    setIsStreaming(true)

    try {
      const body = {
        mode: activeMode,
        contact: aiContext?.contact,
        task: aiContext?.taskText,
        dayNumber: aiContext?.dayNumber,
        profile,
      }

      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        setError(json.error ?? `Server error ${res.status}`)
        return
      }

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        setOutput(prev => prev + decoder.decode(value, { stream: true }))
      }

      // Log successful generation
      appendLog({
        type: 'ai_generated',
        mode: activeMode,
        contact: aiContext?.contact?.name,
        day: aiContext?.dayNumber,
        detail: aiContext?.taskText?.slice(0, 80),
      })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setError((e as Error).message)
      }
    } finally {
      setIsStreaming(false)
    }
  }

  async function copyOutput() {
    await navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const contact = aiContext?.contact
  const hasContact = !!contact?.name

  function tabDisabled(tab: (typeof TABS)[0]) {
    return tab.needsContact && !hasContact
  }

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          style={{ background: 'rgba(28,36,48,0.35)' }}
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className="fixed top-0 right-0 h-full z-50 flex flex-col"
        style={{
          width: 'min(520px, 100vw)',
          background: 'var(--surface)',
          boxShadow: '-8px 0 32px rgba(28,36,48,0.14)',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: '1px solid var(--line)', background: 'var(--ink)' }}
        >
          <div>
            <div
              className="text-xs uppercase tracking-widest mb-0.5"
              style={{ color: 'rgba(237,237,228,0.6)', fontFamily: 'var(--font-ibm-plex-mono)' }}
            >
              AI Assistant
            </div>
            <div
              className="text-base font-semibold"
              style={{ color: 'var(--bg)', fontFamily: 'var(--font-space-grotesk)' }}
            >
              {contact?.name ? `Prof. ${contact.name}` : 'Personal Coach'}
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 rounded-lg text-lg transition-colors"
            style={{ color: 'rgba(237,237,228,0.7)', background: 'rgba(237,237,228,0.08)' }}
          >
            ×
          </button>
        </div>

        {/* Tabs */}
        <div
          className="flex shrink-0 overflow-x-auto"
          style={{ borderBottom: '1px solid var(--line)', background: 'var(--bg)' }}
        >
          {TABS.map(tab => {
            const disabled = tabDisabled(tab)
            const active = activeMode === tab.mode
            return (
              <button
                key={tab.mode}
                disabled={disabled}
                onClick={() => {
                  if (!disabled) {
                    setActiveMode(tab.mode)
                    setOutput('')
                    setError(null)
                  }
                }}
                className="px-4 py-3 text-xs whitespace-nowrap transition-colors shrink-0"
                style={{
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  letterSpacing: '0.05em',
                  color: disabled
                    ? 'var(--line)'
                    : active
                      ? 'var(--accent)'
                      : 'var(--ink-soft)',
                  borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                  background: 'transparent',
                  cursor: disabled ? 'not-allowed' : 'pointer',
                }}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Context summary */}
        <div className="px-5 py-3 shrink-0" style={{ background: 'var(--accent-soft)' }}>
          <ContextSummary mode={activeMode} aiContext={aiContext} profile={profile} />
        </div>

        {/* Output area */}
        <div ref={outputRef} className="flex-1 overflow-y-auto px-5 py-4">
          {!output && !isStreaming && !error && (
            <div
              className="text-sm mt-2"
              style={{ color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)' }}
            >
              {activeMode === 'research' && !hasContact
                ? 'Click "AI" on a contact row first to research a professor.'
                : `Click "${CTA[activeMode]}" to get started.`}
            </div>
          )}

          {isStreaming && !output && (
            <div
              className="text-sm mt-2 animate-pulse"
              style={{ color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)' }}
            >
              Generating...
            </div>
          )}

          {error && (
            <div
              className="text-sm mt-2 p-3 rounded-lg"
              style={{ background: '#EBD3D3', color: 'var(--danger)' }}
            >
              {error}
            </div>
          )}

          {output && (
            <div
              className="text-sm ai-output"
              style={{ color: 'var(--ink)' }}
              dangerouslySetInnerHTML={{ __html: formatOutput(output) }}
            />
          )}
        </div>

        {/* Footer actions */}
        <div
          className="flex items-center gap-3 px-5 py-4 shrink-0"
          style={{ borderTop: '1px solid var(--line)' }}
        >
          <button
            onClick={generate}
            disabled={isStreaming || (TABS.find(t => t.mode === activeMode)?.needsContact && !hasContact)}
            className="flex-1 py-2.5 rounded-lg text-sm font-medium transition-opacity disabled:opacity-40"
            style={{
              background: 'var(--ink)',
              color: 'var(--bg)',
              fontFamily: 'var(--font-space-grotesk)',
            }}
          >
            {isStreaming ? 'Generating…' : CTA[activeMode]}
          </button>

          {output && (
            <button
              onClick={copyOutput}
              className="px-4 py-2.5 rounded-lg text-xs transition-colors"
              style={{
                background: copied ? 'var(--done-soft)' : 'var(--surface-alt)',
                color: copied ? 'var(--done)' : 'var(--ink-soft)',
                fontFamily: 'var(--font-ibm-plex-mono)',
              }}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          )}

          {isStreaming && (
            <button
              onClick={() => abortRef.current?.abort()}
              className="px-4 py-2.5 rounded-lg text-xs"
              style={{
                background: 'var(--surface-alt)',
                color: 'var(--danger)',
                fontFamily: 'var(--font-ibm-plex-mono)',
              }}
            >
              Stop
            </button>
          )}
        </div>
      </div>
    </>
  )
}

function ContextSummary({
  mode,
  aiContext,
  profile,
}: {
  mode: AIMode
  aiContext: AIContext | null
  profile: UserProfile
}) {
  const contact = aiContext?.contact
  const monoStyle: React.CSSProperties = {
    fontFamily: 'var(--font-ibm-plex-mono)',
    fontSize: '11px',
    color: 'var(--accent)',
  }
  const labelStyle: React.CSSProperties = {
    fontFamily: 'var(--font-ibm-plex-mono)',
    fontSize: '10px',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--ink-soft)',
  }

  if (mode === 'coach') {
    return (
      <div>
        <div style={labelStyle}>Day {aiContext?.dayNumber ?? '?'} Task</div>
        <div style={{ ...monoStyle, color: 'var(--ink)' }} className="mt-0.5 line-clamp-2">
          {aiContext?.taskText ?? 'No task selected'}
        </div>
      </div>
    )
  }

  if (!contact?.name) {
    return (
      <div style={labelStyle}>
        No professor selected — click AI on a contact row to load context
      </div>
    )
  }

  return (
    <div className="flex gap-6 flex-wrap">
      <div>
        <div style={labelStyle}>Professor</div>
        <div style={monoStyle}>{contact.name}</div>
      </div>
      <div>
        <div style={labelStyle}>Dept</div>
        <div style={monoStyle}>{contact.dept || '—'}</div>
      </div>
      <div>
        <div style={labelStyle}>Research Area</div>
        <div style={monoStyle}>{contact.area || '—'}</div>
      </div>
      {profile.name && (
        <div>
          <div style={labelStyle}>Your Skills</div>
          <div style={{ ...monoStyle, color: 'var(--ink)' }} className="max-w-[180px] truncate">
            {profile.skills || '—'}
          </div>
        </div>
      )}
    </div>
  )
}

function formatOutput(text: string): string {
  // Convert **text** to <strong>text</strong> for markdown bold
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>')
}
