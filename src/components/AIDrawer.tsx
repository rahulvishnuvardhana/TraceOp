'use client'

import { useState, useEffect, useRef } from 'react'
import type { AIMode, AIContext, UserProfile } from '@/lib/types'
import { appendLog } from '@/lib/log'
import { defaultSubject, outlookWebComposeUrl, mailtoUrl } from '@/lib/outlook'

const TABS: { mode: AIMode; label: string; needsContact: boolean }[] = [
  { mode: 'research', label: 'Research', needsContact: true },
  { mode: 'email', label: 'Email Draft', needsContact: true },
  { mode: 'followup', label: 'Follow-up', needsContact: true },
  { mode: 'ask', label: 'Ask', needsContact: true },
  { mode: 'interview', label: 'Interview Prep', needsContact: true },
  { mode: 'coach', label: 'Task Coach', needsContact: false },
  { mode: 'resume', label: 'Resume', needsContact: false },
]

const CTA: Record<AIMode, string> = {
  research: 'Generate Research Brief',
  email: 'Draft Email',
  followup: 'Draft Follow-up',
  ask: 'Ask',
  interview: 'Prepare Me',
  coach: 'Get Coaching',
  resume: 'Tailor Resume',
  pitch: 'Generate Pitch',
  coop: 'Assess',
  coop_pitch: 'Pitch',
  coop_resume: 'Tailor Resume',
}

interface Props {
  isOpen: boolean
  onClose: () => void
  aiContext: AIContext | null
  profile: UserProfile
  onSaveNote?: (contactId: string, note: string) => void
  onEmailSent?: (contactId: string) => void
  onOpenProfile?: () => void
}

export default function AIDrawer({ isOpen, onClose, aiContext, profile, onSaveNote, onEmailSent, onOpenProfile }: Props) {
  const [activeMode, setActiveMode] = useState<AIMode>('research')
  const [output, setOutput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const [subject, setSubject] = useState('')
  const [sentFlash, setSentFlash] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [question, setQuestion] = useState('')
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

  // Prefill a norms-style subject line for the email / follow-up tabs
  useEffect(() => {
    const base = defaultSubject(aiContext?.contact?.area, profile.name)
    if (activeMode === 'email') setSubject(base)
    else if (activeMode === 'followup') setSubject(`Re: ${base}`)
  }, [activeMode, aiContext?.contact?.area, aiContext?.contact?.id, profile.name])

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
        replyText: activeMode === 'followup' ? replyText : undefined,
        question: activeMode === 'ask' ? question : undefined,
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

  function saveToTracker() {
    const contactId = aiContext?.contact?.id
    if (!contactId || !output || !onSaveNote) return
    const modeLabel = TABS.find(t => t.mode === activeMode)?.label ?? activeMode
    const timestamp = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    const note = `[${modeLabel} · ${timestamp}]\n${output}`
    onSaveNote(contactId, note)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  function markSent() {
    const contactId = aiContext?.contact?.id
    if (!contactId) return
    onEmailSent?.(contactId)
    setSentFlash(true)
    setTimeout(() => setSentFlash(false), 5000)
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

        {/* Mode-specific input: paste the professor's reply / type a question */}
        {activeMode === 'followup' && (
          <div className="px-5 pt-3 shrink-0">
            <div
              className="text-[10px] uppercase tracking-widest mb-1"
              style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)' }}
            >
              Professor&apos;s reply — optional
            </div>
            <textarea
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              rows={3}
              placeholder="Paste their reply to respond in-thread (handles a &quot;no&quot; gracefully too). Leave empty for a polite nudge on a silent thread."
              className="w-full px-2.5 py-2 rounded-lg text-sm resize-none"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-inter)',
              }}
            />
          </div>
        )}
        {activeMode === 'ask' && (
          <div className="px-5 pt-3 shrink-0">
            <div
              className="text-[10px] uppercase tracking-widest mb-1"
              style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)' }}
            >
              Your question
            </div>
            <input
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="e.g. Is this professor likely hiring RAs? What should I emphasize?"
              className="w-full px-2.5 py-2 rounded-lg text-sm"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-inter)',
              }}
            />
          </div>
        )}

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
              style={{ background: 'color-mix(in srgb, var(--danger) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 40%, transparent)', color: 'var(--danger)' }}
            >
              <div>{error}</div>
              {/api key/i.test(error) && onOpenProfile && (
                <button
                  type="button"
                  onClick={onOpenProfile}
                  style={{ marginTop: 8, padding: '6px 12px', borderRadius: 8, background: 'var(--accent)', color: '#04120B', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: 12, fontWeight: 600 }}
                >
                  Add your Anthropic key in Profile →
                </button>
              )}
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

        {/* Send via Outlook — email + follow-up tabs, once a draft exists */}
        {(activeMode === 'email' || activeMode === 'followup') && output && !isStreaming && aiContext?.contact?.email && (
          <div
            className="px-5 py-3 shrink-0"
            style={{ borderTop: '1px solid var(--line)', background: 'var(--surface-alt)' }}
          >
            <div
              className="text-[10px] uppercase tracking-widest mb-1"
              style={{ fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-soft)' }}
            >
              Subject
            </div>
            <input
              value={subject}
              onChange={e => setSubject(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg text-sm mb-2"
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-inter)',
              }}
            />
            <div className="flex items-center gap-2">
              <a
                href={outlookWebComposeUrl(aiContext.contact.email, subject, output)}
                target="_blank"
                rel="noreferrer"
                onClick={markSent}
                className="flex-1 text-center py-2.5 rounded-lg text-sm font-medium"
                style={{ background: 'var(--accent)', color: '#fff', fontFamily: 'var(--font-space-grotesk)' }}
              >
                ✉ Send via Outlook
              </a>
              <a
                href={mailtoUrl(aiContext.contact.email, subject, output)}
                onClick={markSent}
                className="px-4 py-2.5 rounded-lg text-xs"
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink-soft)',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                }}
                title="Open in your default mail app instead"
              >
                Mail app
              </a>
            </div>
            <div
              className="text-[11px] mt-1.5"
              style={{
                color: sentFlash ? 'var(--done)' : 'var(--ink-muted)',
                fontFamily: 'var(--font-ibm-plex-mono)',
              }}
            >
              {sentFlash
                ? `✓ Marked ${aiContext.contact.name || 'professor'} as Emailed — review in Outlook, then send.`
                : `Opens a prefilled draft in your Outlook (${aiContext.contact.email}). Review, then hit send.`}
            </div>
          </div>
        )}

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

          {output && aiContext?.contact?.id && onSaveNote && (
            <button
              onClick={saveToTracker}
              className="px-4 py-2.5 rounded-lg text-xs transition-colors"
              style={{
                background: saved ? 'var(--done-soft)' : 'var(--accent-soft)',
                color: saved ? 'var(--done)' : 'var(--accent-bright)',
                fontFamily: 'var(--font-ibm-plex-mono)',
                border: `1px solid ${saved ? 'rgba(16,185,129,0.3)' : 'rgba(47,224,138,0.25)'}`,
              }}
              title="Save this AI output to the professor's notes in the tracker"
            >
              {saved ? '✓ Saved' : '⊕ Save to Tracker'}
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

function formatOutput(raw: string): string {
  const lines = raw.split('\n')
  const out: string[] = []
  let inUl = false
  let tableLines: string[] = []

  function esc(s: string) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }
  function inline(s: string) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>')
      .replace(/`([^`\n]+?)`/g, '<code style="background:var(--surface-alt);padding:1px 5px;border-radius:3px;font-family:var(--font-ibm-plex-mono);font-size:11px">$1</code>')
  }
  function flushUl() {
    if (inUl) { out.push('</ul>'); inUl = false }
  }
  function flushTable() {
    if (!tableLines.length) return
    const rows = tableLines.filter(l => !/^\|[\s\-:|]+\|$/.test(l.trim()))
    if (!rows.length) { tableLines = []; return }
    const tSt = 'border-collapse:collapse;width:100%;margin:10px 0;font-size:12px'
    const thSt = 'padding:7px 10px;text-align:left;font-family:var(--font-ibm-plex-mono);font-size:10px;letter-spacing:0.05em;text-transform:uppercase;color:var(--ink-muted);border-bottom:2px solid var(--line)'
    const tdSt = 'padding:7px 10px;border-bottom:1px solid var(--surface-alt);vertical-align:top;line-height:1.5'
    out.push(`<table style="${tSt}"><thead><tr>`)
    rows[0].trim().slice(1,-1).split('|').forEach(h => out.push(`<th style="${thSt}">${inline(h.trim())}</th>`))
    out.push('</tr></thead><tbody>')
    for (let i = 1; i < rows.length; i++) {
      out.push('<tr>')
      rows[i].trim().slice(1,-1).split('|').forEach(c => out.push(`<td style="${tdSt}">${inline(c.trim())}</td>`))
      out.push('</tr>')
    }
    out.push('</tbody></table>')
    tableLines = []
  }

  for (const line of lines) {
    const t = line.trim()

    if (t.startsWith('|') && t.endsWith('|')) { flushUl(); tableLines.push(line); continue }
    flushTable()

    if (t.startsWith('# ') && !t.startsWith('## ')) {
      flushUl()
      out.push(`<h1 style="font-family:var(--font-space-grotesk);font-size:17px;font-weight:700;color:var(--ink);margin:18px 0 4px;border-bottom:1px solid var(--line);padding-bottom:6px;letter-spacing:-0.02em">${inline(t.slice(2))}</h1>`)
      continue
    }
    if (t.startsWith('## ')) {
      flushUl()
      out.push(`<h2 style="font-family:var(--font-space-grotesk);font-size:14px;font-weight:700;color:var(--accent-bright);margin:16px 0 4px;letter-spacing:-0.01em">${inline(t.slice(3))}</h2>`)
      continue
    }
    if (t.startsWith('### ')) {
      flushUl()
      out.push(`<h3 style="font-family:var(--font-space-grotesk);font-size:13px;font-weight:600;color:var(--ink);margin:12px 0 3px">${inline(t.slice(4))}</h3>`)
      continue
    }
    if (t === '---' || t === '***' || t === '___') {
      flushUl()
      out.push('<hr style="border:none;border-top:1px solid var(--line);margin:14px 0"/>')
      continue
    }
    if (t.startsWith('- ') || t.startsWith('• ')) {
      if (!inUl) { out.push('<ul style="margin:5px 0 8px;padding-left:20px;list-style:disc">'); inUl = true }
      out.push(`<li style="margin:4px 0;line-height:1.6">${inline(t.slice(2))}</li>`)
      continue
    }
    const numM = t.match(/^(\d+)\.\s+(.+)/)
    if (numM) {
      flushUl()
      out.push(`<p style="margin:4px 0;line-height:1.65;padding-left:2px"><strong style="color:var(--accent-bright);font-family:var(--font-ibm-plex-mono);font-size:11px">${numM[1]}.</strong> ${inline(numM[2])}</p>`)
      continue
    }
    if (t === '') { flushUl(); out.push('<div style="height:7px"></div>'); continue }

    flushUl()
    out.push(`<p style="margin:3px 0;line-height:1.65">${inline(line)}</p>`)
  }

  flushUl()
  flushTable()
  return out.join('\n')
}
