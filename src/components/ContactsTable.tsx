'use client'

import { useState, useRef, useMemo, useEffect, Fragment, type CSSProperties } from 'react'
import type { Contact, ContactStatus, AIContext, Paper, UserProfile, DuplicateMatch } from '@/lib/types'
import { needsFollowUp, daysSinceEmailed, findDuplicateContact } from '@/lib/utils'
import { computeFitScore, type FitLevel } from '@/lib/fitScore'
import DuplicateContactPrompt from './DuplicateContactPrompt'

type PasteStatus = 'idle' | 'reading' | 'fetching' | 'extracting' | 'done' | 'error'

interface ExtractedContact {
  name: string | null
  dept: string | null
  area: string | null
  email: string | null
  githubUrl: string | null
  linkedinUrl: string | null
  googleScholar: string | null
  facultyPage: string | null
  labName: string | null
  labWebsite: string | null
  researchSummary: string | null
  recentPapers: Paper[] | null
  isHiring: 'yes' | 'maybe' | 'no' | 'unknown' | null
  hiringNote: string | null
}

const STATUSES: ContactStatus[] = [
  'Not contacted', 'Emailed', 'Followed up', 'Responded', 'Interview', 'Offer', 'Declined',
]

const STATUS_CFG: Record<ContactStatus, { bg: string; color: string; dot: string }> = {
  'Not contacted': { bg: 'var(--s-none-bg)',       color: 'var(--s-none)',       dot: 'var(--s-none)' },
  'Emailed':       { bg: 'var(--s-emailed-bg)',     color: 'var(--s-emailed)',    dot: 'var(--s-emailed)' },
  'Followed up':   { bg: 'var(--s-followed-bg)',    color: 'var(--s-followed)',   dot: 'var(--s-followed)' },
  'Responded':     { bg: 'var(--s-responded-bg)',   color: 'var(--s-responded)',  dot: 'var(--s-responded)' },
  'Interview':     { bg: 'var(--s-interview-bg)',   color: 'var(--s-interview)',  dot: 'var(--s-interview)' },
  'Offer':         { bg: 'var(--s-offer-bg)',       color: 'var(--s-offer)',      dot: 'var(--s-offer)' },
  'Declined':      { bg: 'var(--s-declined-bg)',    color: 'var(--s-declined)',   dot: 'var(--s-declined)' },
}

const BOARD_COLUMNS: ContactStatus[] = ['Not contacted', 'Emailed', 'Followed up', 'Responded', 'Interview', 'Offer']

function StatusBadge({ status, compact = false }: { status: ContactStatus; compact?: boolean }) {
  const cfg = STATUS_CFG[status]
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full font-medium whitespace-nowrap"
      style={{
        background: cfg.bg,
        color: cfg.color,
        padding: compact ? '2px 7px' : '3px 9px',
        fontSize: compact ? '10px' : '11px',
        fontFamily: 'var(--font-ibm-plex-mono)',
      }}
    >
      <span
        className="rounded-full shrink-0"
        style={{ width: 5, height: 5, background: cfg.dot, display: 'inline-block' }}
      />
      {status}
    </span>
  )
}

const FIT_CFG: Record<FitLevel, { bg: string; color: string; dot: string; label: string }> = {
  strong:   { bg: 'var(--done-soft)',      color: 'var(--done)',       dot: 'var(--done)',       label: 'Strong Fit' },
  moderate: { bg: 'var(--s-emailed-bg)',   color: 'var(--s-emailed)',  dot: 'var(--s-emailed)',  label: 'Moderate Fit' },
  weak:     { bg: 'var(--surface-alt)',    color: 'var(--ink-muted)',  dot: 'var(--ink-muted)',  label: 'Weak Fit' },
  unknown:  { bg: 'var(--surface-alt)',    color: 'var(--ink-muted)',  dot: 'var(--ink-muted)',  label: 'Unscored' },
}

function FitBadge({ contact, profile, compact = false, onClick }: { contact: Contact; profile: UserProfile; compact?: boolean; onClick?: () => void }) {
  const { level, matchedTerms } = computeFitScore(contact, profile)
  const cfg = FIT_CFG[level]
  if (level === 'unknown') return null
  return (
    <span
      onClick={onClick}
      title={onClick ? 'Why this fit?' : matchedTerms.length ? `Matched: ${matchedTerms.join(', ')}` : undefined}
      className="inline-flex items-center gap-1 rounded-full font-medium whitespace-nowrap"
      style={{
        background: cfg.bg,
        color: cfg.color,
        padding: compact ? '2px 7px' : '3px 9px',
        fontSize: compact ? '10px' : '11px',
        fontFamily: 'var(--font-ibm-plex-mono)',
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <span
        className="rounded-full shrink-0"
        style={{ width: 5, height: 5, background: cfg.dot, display: 'inline-block' }}
      />
      {cfg.label}
      {onClick && <span style={{ opacity: 0.55, fontSize: '10px' }}>▾</span>}
    </span>
  )
}

// Expandable "why this fit" panel — the matched keywords and the gaps behind the score.
function FitWhy({ contact, profile }: { contact: Contact; profile: UserProfile }) {
  const { level, matchedTerms, gapTerms } = computeFitScore(contact, profile)
  const mono = 'var(--font-ibm-plex-mono)'
  const chip = (t: string, color: string, bg: string) => (
    <span key={t} style={{ padding: '2px 8px', borderRadius: 999, background: bg, color, fontFamily: mono, fontSize: '10px' }}>{t}</span>
  )
  const lbl: CSSProperties = { fontFamily: mono, fontSize: '10px', color: 'var(--ink-soft)', textTransform: 'uppercase', letterSpacing: '0.06em', marginRight: 6 }
  const none = <span style={{ color: 'var(--ink-muted)', fontFamily: mono, fontSize: '11px' }}>—</span>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 }}>
      <div style={{ fontFamily: mono, fontSize: '10px', color: 'var(--ink-soft)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        Why this fit{level !== 'unknown' ? ` · ${level}` : ''}
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={lbl}>Matched</span>
        {matchedTerms.length ? matchedTerms.map(t => chip(t, 'var(--done)', 'var(--done-soft)')) : <span style={{ color: 'var(--ink-muted)', fontFamily: mono, fontSize: '11px' }}>no overlap with your profile yet</span>}
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={lbl}>Gaps</span>
        {gapTerms.length ? gapTerms.map(t => chip(t, 'var(--gold)', 'color-mix(in srgb, var(--gold) 16%, transparent)')) : none}
      </div>
    </div>
  )
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('')
  const colors = ['#2563EB', '#7C3AED', '#0369A1', '#047857', '#B45309', '#C05B20']
  const idx = name.charCodeAt(0) % colors.length
  return (
    <div
      className="shrink-0 flex items-center justify-center rounded-full text-white font-semibold"
      style={{
        width: 28,
        height: 28,
        background: colors[idx],
        fontSize: '11px',
        fontFamily: 'var(--font-space-grotesk)',
      }}
    >
      {initials || '?'}
    </div>
  )
}

interface Props {
  contacts: Contact[]
  onUpdate: (id: string, patch: Partial<Contact>) => void
  onDelete: (id: string) => void
  onAdd: () => string
  onOpenAI: (ctx: AIContext) => void
  onViewProfile: (contact: Contact) => void
  apiKey?: string
  profile: UserProfile
  followUpThreshold?: number
  onContactMerged?: (name: string) => void
  jumpToId?: string | null
}

interface DupPromptState {
  patch: Partial<Contact>
  match: DuplicateMatch
  discardContactId?: string
}

export default function ContactsTable({ contacts, onUpdate, onDelete, onAdd, onOpenAI, onViewProfile, apiKey, profile, followUpThreshold = 7, onContactMerged, jumpToId }: Props) {
  const [view, setView] = useState<'table' | 'board'>('table')
  const [groupBy, setGroupBy] = useState<'status' | 'dept' | 'fit'>('status')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [pasteStatus, setPasteStatus] = useState<PasteStatus>('idle')
  const [pasteMsg, setPasteMsg] = useState('')
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [urlDraft, setUrlDraft] = useState('')
  const [dupPrompt, setDupPrompt] = useState<DupPromptState | null>(null)
  const pasteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const urlInputRef = useRef<HTMLInputElement | null>(null)

  // Jump-to-contact from the PipelineStats overdue banner
  useEffect(() => {
    if (!jumpToId) return
    const row = document.querySelector(`[data-contact-id="${jumpToId}"]`)
    row?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setHighlightedId(jumpToId)
    const t = setTimeout(() => setHighlightedId(null), 2000)
    return () => clearTimeout(t)
  }, [jumpToId])

  function isUrl(s: string) { return /^https?:\/\//i.test(s.trim()) }

  async function runExtraction(input: string): Promise<{ ext: ExtractedContact; pagesRead: number } | null> {
    const asUrl = isUrl(input)

    if (asUrl) {
      setPasteStatus('fetching')
      setPasteMsg('Fetching page…')
    } else {
      setPasteStatus('extracting')
      setPasteMsg('Reading with AI…')
    }

    try {
      const body = asUrl
        ? { url: input.trim(), apiKey }
        : { text: input, apiKey }

      if (asUrl) {
        // Brief pause so the UI updates before the long network call
        await new Promise(r => setTimeout(r, 50))
        setPasteMsg('Fetching page & links…')
      }

      const res = await fetch('/api/contact-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (asUrl) {
        setPasteStatus('extracting')
        setPasteMsg('Extracting with AI…')
      }
      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || 'Extraction failed')

      const ext: ExtractedContact = data.extracted
      if (!ext.name && !ext.email && !ext.dept) {
        setPasteStatus('error')
        setPasteMsg('Could not find professor info in that text')
        clearAfter(3000)
        return null
      }
      return { ext, pagesRead: data.pagesRead ?? 0 }
    } catch (e) {
      setPasteStatus('error')
      setPasteMsg((e as Error).message)
      clearAfter(3000)
      return null
    }
  }

  function buildPatch(ext: ExtractedContact): Partial<Contact> {
    const patch: Partial<Contact> = {}
    if (ext.name)           patch.name           = ext.name
    if (ext.dept)           patch.dept           = ext.dept
    if (ext.area)           patch.area           = ext.area
    if (ext.email)          patch.email          = ext.email
    if (ext.githubUrl)      patch.githubUrl      = ext.githubUrl
    if (ext.linkedinUrl)    patch.linkedinUrl    = ext.linkedinUrl
    if (ext.googleScholar)  patch.googleScholar  = ext.googleScholar
    if (ext.facultyPage)    patch.facultyPage    = ext.facultyPage
    if (ext.labName)        patch.labName        = ext.labName
    if (ext.labWebsite)     patch.labWebsite     = ext.labWebsite
    if (ext.researchSummary) patch.researchSummary = ext.researchSummary
    if (ext.recentPapers && ext.recentPapers.length) patch.recentPapers = ext.recentPapers
    if (ext.isHiring)       patch.isHiring       = ext.isHiring
    if (ext.hiringNote)     patch.hiringNote     = ext.hiringNote
    return patch
  }

  function announceFilled(patch: Partial<Contact>, pagesRead: number) {
    const coreFields = ['name', 'dept', 'area', 'email', 'githubUrl', 'linkedinUrl', 'googleScholar', 'facultyPage', 'labName']
    const filled = Object.keys(patch).length
    const richFound = coreFields.filter(k => patch[k as keyof Contact]).length
    const pageLabel = pagesRead > 1 ? ` · ${pagesRead} pages read` : ''
    setPasteStatus('done')
    setPasteMsg(`Filled ${filled} field${filled !== 1 ? 's' : ''} · ${richFound} profile fields${pageLabel}`)
    clearAfter(2500)
  }

  async function extractAndFill(input: string, existingContactId?: string) {
    if (!input.trim()) return
    const result = await runExtraction(input)
    if (!result) return
    const { ext, pagesRead } = result
    const patch = buildPatch(ext)

    const match = findDuplicateContact(
      { name: ext.name ?? '', email: ext.email ?? '', facultyPage: ext.facultyPage ?? '' },
      contacts,
      existingContactId,
    )

    if (match) {
      setDupPrompt({ patch, match, discardContactId: existingContactId })
      setPasteStatus('idle')
      setPasteMsg('')
      return
    }

    const id = existingContactId ?? onAdd()
    onUpdate(id, patch)
    setHighlightedId(id)
    setTimeout(() => setHighlightedId(null), 2500)
    announceFilled(patch, pagesRead)
  }

  function resolveMergeIntoExisting() {
    if (!dupPrompt) return
    const { match, patch, discardContactId } = dupPrompt
    onUpdate(match.contact.id, patch)
    if (discardContactId) onDelete(discardContactId)
    setHighlightedId(match.contact.id)
    setTimeout(() => setHighlightedId(null), 2500)
    onContactMerged?.(match.contact.name || patch.name || 'unnamed')
    setDupPrompt(null)
    setPasteStatus('done')
    setPasteMsg(`Merged into ${match.contact.name || 'existing contact'}`)
    clearAfter(2500)
  }

  function resolveCreateSeparate() {
    if (!dupPrompt) return
    const { patch, discardContactId } = dupPrompt
    const id = discardContactId ?? onAdd()
    onUpdate(id, patch)
    setHighlightedId(id)
    setTimeout(() => setHighlightedId(null), 2500)
    setDupPrompt(null)
    setPasteStatus('done')
    setPasteMsg('Created as separate contact')
    clearAfter(2500)
  }

  function cancelDupPrompt() {
    setDupPrompt(null)
    setPasteStatus('idle')
    setPasteMsg('')
  }

  async function handleSmartPasteClick() {
    if (!navigator.clipboard?.readText) {
      setPasteStatus('error')
      setPasteMsg('Clipboard access not available — use the URL field below')
      clearAfter(3000)
      return
    }
    setPasteStatus('reading')
    setPasteMsg('Reading clipboard…')
    try {
      const text = await navigator.clipboard.readText()
      if (!text.trim()) {
        setPasteStatus('error')
        setPasteMsg('Clipboard is empty — copy a URL or professor page text first')
        clearAfter(2500)
        return
      }
      await extractAndFill(text)
    } catch {
      setPasteStatus('error')
      setPasteMsg('Could not read clipboard — paste into the URL field or Name field')
      clearAfter(3500)
    }
  }

  async function handleUrlSubmit() {
    const url = urlDraft.trim()
    if (!url) return
    if (!isUrl(url)) {
      setPasteStatus('error')
      setPasteMsg('Enter a full URL starting with https://')
      clearAfter(2500)
      return
    }
    setShowUrlInput(false)
    setUrlDraft('')
    await extractAndFill(url)
  }

  function handleNamePaste(e: React.ClipboardEvent<HTMLInputElement>, contactId: string) {
    const text = e.clipboardData.getData('text')
    if (!text || (text.length < 50 && !text.includes('\n'))) return
    e.preventDefault()
    extractAndFill(text, contactId)
  }

  function clearAfter(ms: number) {
    if (pasteTimerRef.current) clearTimeout(pasteTimerRef.current)
    pasteTimerRef.current = setTimeout(() => {
      setPasteStatus('idle')
      setPasteMsg('')
    }, ms)
  }

  function handleStatusChange(contact: Contact, newStatus: ContactStatus) {
    const patch: Partial<Contact> = { status: newStatus }
    if (newStatus === 'Emailed' && !contact.emailedAt) {
      patch.emailedAt = new Date().toISOString()
    }
    onUpdate(contact.id, patch)
  }

  const followUpCount = contacts.filter(c => needsFollowUp(c, followUpThreshold)).length

  const sortedContacts = useMemo(() => {
    return [...contacts].sort((a, b) => {
      const aFu = needsFollowUp(a, followUpThreshold)
      const bFu = needsFollowUp(b, followUpThreshold)
      if (aFu !== bFu) return aFu ? -1 : 1
      if (aFu && bFu) {
        return (daysSinceEmailed(b) ?? 0) - (daysSinceEmailed(a) ?? 0)
      }
      return 0
    })
  }, [contacts, followUpThreshold])

  // Board columns depend on the Group-by choice: status (default), department, or fit tier.
  const boardColumns = useMemo(() => {
    type Col = { key: string; label: string; color: string; dot: string; match: (c: Contact) => boolean }
    if (groupBy === 'dept') {
      const depts = [...new Set(contacts.map(c => c.dept.trim()).filter(Boolean))].sort()
      const cols: Col[] = depts.map(d => ({ key: d, label: d, color: 'var(--ink-soft)', dot: 'var(--ink-muted)', match: c => c.dept.trim() === d }))
      if (contacts.some(c => !c.dept.trim())) cols.push({ key: '_none', label: 'No dept', color: 'var(--ink-muted)', dot: 'var(--ink-muted)', match: c => !c.dept.trim() })
      return cols
    }
    if (groupBy === 'fit') {
      const order: FitLevel[] = ['strong', 'moderate', 'weak', 'unknown']
      return order.map(l => ({ key: l, label: FIT_CFG[l].label, color: FIT_CFG[l].color, dot: FIT_CFG[l].dot, match: (c: Contact) => computeFitScore(c, profile).level === l }))
    }
    return BOARD_COLUMNS.map(s => ({ key: s, label: s, color: STATUS_CFG[s].color, dot: STATUS_CFG[s].dot, match: (c: Contact) => c.status === s }))
  }, [groupBy, contacts, profile])

  function handleNameBlur(c: Contact) {
    if (!c.name.trim()) return
    if (c.email.trim() || c.facultyPage.trim()) return
    if (c.status !== 'Not contacted') return
    const match = findDuplicateContact({ name: c.name, email: c.email, facultyPage: c.facultyPage }, contacts, c.id)
    if (match) setDupPrompt({ patch: { name: c.name }, match, discardContactId: c.id })
  }

  return (
    <div
      className="rounded-2xl flex flex-col"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--line)',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      {/* ── Header ── */}
      <div
        className="flex items-center justify-between px-4 py-3 shrink-0"
        style={{ borderBottom: '1px solid var(--line)' }}
      >
        <div className="flex items-center gap-3">
          <h3
            className="font-semibold"
            style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '14px', color: 'var(--ink)' }}
          >
            Outreach Tracker
          </h3>
          {contacts.length > 0 && (
            <span
              className="rounded-full px-2 py-0.5"
              style={{
                background: 'var(--surface-alt)',
                color: 'var(--ink-soft)',
                fontFamily: 'var(--font-ibm-plex-mono)',
                fontSize: '11px',
              }}
            >
              {contacts.length}
            </span>
          )}
          {followUpCount > 0 && (
            <span
              className="rounded-full px-2 py-0.5 font-medium"
              style={{
                background: 'var(--s-followed-bg)',
                color: 'var(--s-followed)',
                fontFamily: 'var(--font-ibm-plex-mono)',
                fontSize: '11px',
              }}
            >
              {followUpCount} due
            </span>
          )}
        </div>

        {/* Group-by (board only) */}
        {view === 'board' && (
          <select
            value={groupBy}
            onChange={e => setGroupBy(e.target.value as typeof groupBy)}
            aria-label="Group board by"
            style={{ padding: '5px 10px', borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '11px', cursor: 'pointer' }}
          >
            <option value="status">Group: Status</option>
            <option value="dept">Group: Dept</option>
            <option value="fit">Group: Fit</option>
          </select>
        )}
        {/* View toggle */}
        <div
          className="flex rounded-lg overflow-hidden"
          style={{ border: '1px solid var(--line)', background: 'var(--surface-alt)' }}
        >
          {(['table', 'board'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              style={{
                padding: '4px 10px',
                fontSize: '11px',
                fontFamily: 'var(--font-ibm-plex-mono)',
                cursor: 'pointer',
                border: 'none',
                background: view === v ? 'var(--ink)' : 'transparent',
                color: view === v ? 'var(--bg)' : 'var(--ink-soft)',
                transition: 'background 0.15s, color 0.15s',
              }}
            >
              {v === 'table' ? '≡ Table' : '⊞ Board'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table view ── */}
      {view === 'table' && (
        <div className="flex-1 overflow-auto">
          {contacts.length === 0 ? (
            <EmptyState onAdd={onAdd} />
          ) : (
            <table className="w-full" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--surface-alt)' }}>
                  {['Professor', 'Dept / Area', 'Email', 'Status', 'Actions'].map(h => (
                    <th
                      key={h}
                      className="text-left px-4 py-2.5"
                      style={{
                        fontFamily: 'var(--font-ibm-plex-mono)',
                        fontSize: '10px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        color: 'var(--ink-soft)',
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedContacts.map((c, i) => {
                  const fu = needsFollowUp(c, followUpThreshold)
                  const daysAgo = daysSinceEmailed(c)
                  const isExpanded = expandedId === c.id

                  const isHighlighted = highlightedId === c.id

                  return (
                    <Fragment key={c.id}>
                    <tr
                      data-contact-id={c.id}
                      data-contact-row="true"
                      className="group"
                        style={{
                          borderBottom: '1px solid var(--line)',
                          background: isHighlighted
                            ? 'rgba(16,185,129,0.06)'
                            : fu ? 'rgba(251,191,36,0.04)' : 'transparent',
                          outline: isHighlighted ? '1px solid rgba(16,185,129,0.35)' : 'none',
                          transition: 'background 0.15s, outline 0.2s',
                        }}
                        onMouseEnter={e => { if (!isHighlighted) (e.currentTarget as HTMLElement).style.background = 'var(--surface-hover)' }}
                        onMouseLeave={e => { if (!isHighlighted) (e.currentTarget as HTMLElement).style.background = fu ? 'rgba(251,191,36,0.04)' : 'transparent' }}
                      >
                        {/* Professor name + avatar */}
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={c.name} />
                            <div className="min-w-0">
                              <input
                                type="text"
                                value={c.name}
                                onChange={e => onUpdate(c.id, { name: e.target.value })}
                                onPaste={e => handleNamePaste(e, c.id)}
                                onBlur={() => handleNameBlur(c)}
                                placeholder="Prof. name"
                                title="Paste a professor's bio or profile page here to auto-fill"
                                className="block w-full bg-transparent text-sm font-medium"
                                style={{
                                  color: 'var(--ink)',
                                  border: 'none',
                                  outline: 'none',
                                  fontFamily: 'var(--font-inter)',
                                  minWidth: 80,
                                }}
                              />
                              {fu && (
                                <div style={{ fontSize: '10px', color: 'var(--s-followed)', fontFamily: 'var(--font-ibm-plex-mono)' }}>
                                  ↑ {daysAgo}d silent
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Dept / Area stacked */}
                        <td className="px-4 py-2.5">
                          <input
                            type="text"
                            value={c.dept}
                            onChange={e => onUpdate(c.id, { dept: e.target.value })}
                            placeholder="Dept"
                            className="block w-full bg-transparent text-xs font-medium"
                            style={{ color: 'var(--ink)', border: 'none', outline: 'none', minWidth: 50 }}
                          />
                          <input
                            type="text"
                            value={c.area}
                            onChange={e => onUpdate(c.id, { area: e.target.value })}
                            placeholder="Research area"
                            className="block w-full bg-transparent"
                            style={{ color: 'var(--ink-soft)', border: 'none', outline: 'none', fontSize: '11px', marginTop: 1 }}
                          />
                        </td>

                        {/* Email + GitHub */}
                        <td className="px-4 py-2.5">
                          <input
                            type="text"
                            value={c.email}
                            onChange={e => onUpdate(c.id, { email: e.target.value })}
                            placeholder="email"
                            className="block w-full bg-transparent text-xs"
                            style={{ color: 'var(--ink-soft)', border: 'none', outline: 'none', minWidth: 80 }}
                          />
                          {c.githubUrl ? (
                            <a
                              href={c.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={c.githubUrl}
                              className="inline-flex items-center gap-1 mt-0.5"
                              style={{
                                fontSize: '10px',
                                fontFamily: 'var(--font-ibm-plex-mono)',
                                color: 'var(--s-responded)',
                                textDecoration: 'none',
                                maxWidth: 140,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                display: 'flex',
                              }}
                              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.textDecoration = 'underline' }}
                              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.textDecoration = 'none' }}
                            >
                              <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
                              </svg>
                              {c.githubUrl.replace('https://github.com/', '')}
                            </a>
                          ) : (
                            <input
                              type="text"
                              value={c.githubUrl ?? ''}
                              onChange={e => onUpdate(c.id, { githubUrl: e.target.value })}
                              placeholder="github.com/..."
                              className="block w-full bg-transparent"
                              style={{ color: 'var(--ink-muted)', border: 'none', outline: 'none', fontSize: '10px', fontFamily: 'var(--font-ibm-plex-mono)', marginTop: 1 }}
                            />
                          )}
                        </td>

                        {/* Status badge + dropdown */}
                        <td className="px-4 py-2.5">
                          <div className="relative inline-block">
                            <select
                              value={c.status}
                              onChange={e => handleStatusChange(c, e.target.value as ContactStatus)}
                              style={{
                                position: 'absolute',
                                inset: 0,
                                opacity: 0,
                                cursor: 'pointer',
                                width: '100%',
                                zIndex: 1,
                              }}
                            >
                              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <StatusBadge status={c.status} compact />
                          </div>
                          <div className="mt-1">
                            <FitBadge contact={c} profile={profile} compact onClick={() => setExpandedId(isExpanded ? null : c.id)} />
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1">
                            <ActionBtn
                              icon="👁"
                              label="Profile"
                              onClick={() => onViewProfile(c)}
                            />
                            <ActionBtn
                              icon="🔍"
                              label="Research"
                              onClick={() => onOpenAI({ mode: 'research', contact: c })}
                            />
                            <ActionBtn
                              icon="✉"
                              label="Email"
                              onClick={() => onOpenAI({ mode: 'email', contact: c })}
                            />
                            {c.status === 'Interview' && (
                              <ActionBtn
                                icon="🎯"
                                label="Prep"
                                onClick={() => onOpenAI({ mode: 'interview', contact: c })}
                                highlight
                              />
                            )}
                            <button
                              onClick={() => onDelete(c.id)}
                              title="Remove"
                              style={{
                                marginLeft: 4,
                                width: 22,
                                height: 22,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: 6,
                                border: 'none',
                                background: 'none',
                                color: 'var(--ink-muted)',
                                cursor: 'pointer',
                                fontSize: 16,
                                lineHeight: 1,
                                transition: 'color 0.1s, background 0.1s',
                              }}
                              onMouseEnter={e => {
                                const el = e.currentTarget as HTMLElement
                                el.style.color = 'var(--danger)'
                                el.style.background = 'var(--danger-soft)'
                              }}
                              onMouseLeave={e => {
                                const el = e.currentTarget as HTMLElement
                                el.style.color = 'var(--ink-muted)'
                                el.style.background = 'none'
                              }}
                            >
                              ×
                            </button>
                          </div>
                        </td>
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={5} style={{ padding: '0 16px 14px', background: 'var(--surface-alt)', borderBottom: '1px solid var(--line)' }}>
                          <FitWhy contact={c} profile={profile} />
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Board view ── */}
      {view === 'board' && (
        <div className="flex-1 overflow-x-auto p-3">
          {contacts.length === 0 ? (
            <EmptyState onAdd={onAdd} />
          ) : (
            <div className="flex gap-3" style={{ minWidth: 'max-content' }}>
              {boardColumns.map(col => {
                const cards = sortedContacts.filter(col.match)
                return (
                  <div key={col.key} className="flex flex-col gap-2" style={{ width: 180 }}>
                    {/* Column header */}
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full" style={{ width: 6, height: 6, background: col.dot, display: 'inline-block' }} />
                        <span style={{ fontSize: '10px', fontFamily: 'var(--font-ibm-plex-mono)', color: col.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                          {col.label}
                        </span>
                      </div>
                      <span style={{ fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)', color: 'var(--ink-muted)' }}>
                        {cards.length}
                      </span>
                    </div>

                    {/* Cards */}
                    <div className="flex flex-col gap-2">
                      {cards.map(c => (
                        <BoardCard
                          key={c.id}
                          contact={c}
                          profile={profile}
                          followUpThreshold={followUpThreshold}
                          onStatusChange={s => handleStatusChange(c, s)}
                          onOpenAI={onOpenAI}
                          onViewProfile={onViewProfile}
                          onDelete={() => onDelete(c.id)}
                        />
                      ))}
                      {cards.length === 0 && (
                        <div
                          className="rounded-xl py-4 text-center"
                          style={{
                            border: '1.5px dashed var(--line)',
                            color: 'var(--ink-muted)',
                            fontFamily: 'var(--font-ibm-plex-mono)',
                            fontSize: '10px',
                          }}
                        >
                          empty
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Footer: add + smart paste + URL input ── */}
      <div
        className="px-4 py-3 shrink-0 flex flex-col gap-2"
        style={{ borderTop: '1px solid var(--line)' }}
      >
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2 text-xs transition-colors"
            style={{
              fontFamily: 'var(--font-ibm-plex-mono)',
              color: 'var(--ink-soft)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px 0',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--accent)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--ink-soft)' }}
          >
            <span
              className="flex items-center justify-center rounded-md"
              style={{ width: 18, height: 18, background: 'var(--surface-alt)', color: 'var(--ink-soft)', fontSize: 14, lineHeight: 1, fontWeight: 300 }}
            >
              +
            </span>
            Add professor
          </button>

          {/* Divider */}
          <div style={{ width: 1, height: 14, background: 'var(--line)' }} />

          {/* Smart paste — clipboard text or URL */}
          {(() => {
            const busy = pasteStatus === 'extracting' || pasteStatus === 'reading' || pasteStatus === 'fetching'
            return (
              <button
                type="button"
                onClick={handleSmartPasteClick}
                disabled={busy}
                title="Copy a professor URL or page text, then click"
                className="flex items-center gap-1.5 text-xs rounded-lg transition-all"
                style={{
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  padding: '4px 10px',
                  border: '1px solid var(--line)',
                  background: pasteStatus === 'done' ? 'var(--done-soft)' : pasteStatus === 'error' ? 'var(--danger-soft)' : 'var(--surface-alt)',
                  color: pasteStatus === 'done' ? 'var(--done)' : pasteStatus === 'error' ? 'var(--danger)' : 'var(--ink-soft)',
                  cursor: busy ? 'default' : 'pointer',
                  opacity: busy ? 0.7 : 1,
                  fontSize: '11px',
                }}
              >
                {busy ? (
                  <>
                    <span style={{ display: 'inline-block', width: 10, height: 10, border: '1.5px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                    {pasteMsg}
                  </>
                ) : pasteStatus === 'done' ? (
                  <>✓ {pasteMsg}</>
                ) : pasteStatus === 'error' ? (
                  <>⚠ {pasteMsg}</>
                ) : (
                  <><span style={{ fontSize: 13 }}>📋</span> Smart paste</>
                )}
              </button>
            )
          })()}

          {/* URL button */}
          <button
            type="button"
            onClick={() => {
              setShowUrlInput(v => {
                if (!v) setTimeout(() => urlInputRef.current?.focus(), 50)
                return !v
              })
            }}
            title="Paste a faculty page URL to auto-fill"
            className="flex items-center gap-1.5 text-xs rounded-lg transition-all"
            style={{
              fontFamily: 'var(--font-ibm-plex-mono)',
              padding: '4px 10px',
              border: `1px solid ${showUrlInput ? 'var(--accent)' : 'var(--line)'}`,
              background: showUrlInput ? 'var(--accent-soft)' : 'var(--surface-alt)',
              color: showUrlInput ? 'var(--accent-bright)' : 'var(--ink-soft)',
              cursor: 'pointer',
              fontSize: '11px',
              transition: 'all 0.15s',
            }}
          >
            🔗 From URL
          </button>
        </div>

        {/* URL input row */}
        {showUrlInput && (
          <div className="flex items-center gap-2">
            <input
              ref={urlInputRef}
              type="url"
              value={urlDraft}
              onChange={e => setUrlDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleUrlSubmit(); if (e.key === 'Escape') { setShowUrlInput(false); setUrlDraft('') } }}
              placeholder="https://coe.northeastern.edu/people/..."
              style={{
                flex: 1,
                background: 'var(--surface-alt)',
                border: '1px solid var(--accent)',
                borderRadius: 8,
                color: 'var(--ink)',
                fontSize: '12px',
                fontFamily: 'var(--font-ibm-plex-mono)',
                padding: '5px 10px',
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={handleUrlSubmit}
              style={{
                padding: '5px 14px',
                borderRadius: 8,
                border: 'none',
                background: 'var(--accent)',
                color: '#04120B',
                fontSize: '11px',
                fontFamily: 'var(--font-ibm-plex-mono)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              Fetch →
            </button>
            <button
              type="button"
              onClick={() => { setShowUrlInput(false); setUrlDraft('') }}
              style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        )}

        {/* Tip — only when idle and no URL input */}
        {pasteStatus === 'idle' && !showUrlInput && (
          <span style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px', color: 'var(--ink-muted)' }}>
            Smart paste reads your clipboard · From URL fetches a faculty page automatically · or paste into a Name field
          </span>
        )}
      </div>

      {dupPrompt && (
        <DuplicateContactPrompt
          match={dupPrompt.match}
          patch={dupPrompt.patch}
          onMerge={resolveMergeIntoExisting}
          onCreateSeparate={resolveCreateSeparate}
          onCancel={cancelDupPrompt}
        />
      )}
    </div>
  )
}

function ActionBtn({
  icon, label, onClick, highlight = false
}: {
  icon: string; label: string; onClick: () => void; highlight?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        padding: '2px 7px',
        borderRadius: 6,
        border: '1px solid transparent',
        background: highlight ? 'var(--s-interview-bg)' : 'var(--surface-alt)',
        color: highlight ? 'var(--s-interview)' : 'var(--ink-soft)',
        fontFamily: 'var(--font-ibm-plex-mono)',
        fontSize: '10px',
        cursor: 'pointer',
        transition: 'background 0.15s, color 0.15s, border-color 0.15s',
        whiteSpace: 'nowrap',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement
        el.style.background = highlight ? 'rgba(52,211,153,0.25)' : 'rgba(47,224,138,0.18)'
        el.style.color = highlight ? '#34D399' : 'var(--accent-bright)'
        el.style.borderColor = highlight ? 'rgba(52,211,153,0.4)' : 'rgba(47,224,138,0.4)'
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement
        el.style.background = highlight ? 'var(--s-interview-bg)' : 'var(--surface-alt)'
        el.style.color = highlight ? 'var(--s-interview)' : 'var(--ink-soft)'
        el.style.borderColor = 'transparent'
      }}
    >
      {icon} {label}
    </button>
  )
}

function BoardCard({
  contact: c, profile, followUpThreshold = 7, onStatusChange, onOpenAI, onViewProfile, onDelete,
}: {
  contact: Contact
  profile: UserProfile
  followUpThreshold?: number
  onStatusChange: (s: ContactStatus) => void
  onOpenAI: (ctx: AIContext) => void
  onViewProfile: (contact: Contact) => void
  onDelete: () => void
}) {
  const fu = needsFollowUp(c, followUpThreshold)
  const daysAgo = daysSinceEmailed(c)

  return (
    <div
      className="card-lift rounded-xl p-3 flex flex-col gap-2"
      style={{
        background: 'var(--surface)',
        border: `1px solid ${fu ? 'var(--s-followed)' : 'var(--line)'}`,
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar name={c.name} />
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate" style={{ color: 'var(--ink)', maxWidth: 100 }}>
              {c.name || 'Unnamed'}
            </div>
            {c.dept && (
              <div style={{ fontSize: '10px', color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)' }}>
                {c.dept}
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onDelete}
          style={{ fontSize: 14, color: 'var(--ink-muted)', background: 'none', border: 'none', cursor: 'pointer', lineHeight: 1, padding: 2 }}
        >
          ×
        </button>
      </div>

      {c.area && (
        <div
          className="rounded-lg px-2 py-1 text-xs truncate"
          style={{ background: 'var(--surface-alt)', color: 'var(--ink-soft)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px' }}
        >
          {c.area}
        </div>
      )}

      {fu && (
        <div style={{ fontSize: '10px', color: 'var(--s-followed)', fontFamily: 'var(--font-ibm-plex-mono)' }}>
          ↑ Silent {daysAgo}d
        </div>
      )}

      <FitBadge contact={c} profile={profile} compact />

      <div className="flex items-center gap-1 flex-wrap">
        <button type="button" onClick={() => onViewProfile(c)} title="View Profile" style={iconBtnStyle}>👁</button>
        <button type="button" onClick={() => onOpenAI({ mode: 'research', contact: c })} title="Research" style={iconBtnStyle}>🔍</button>
        <button type="button" onClick={() => onOpenAI({ mode: 'email', contact: c })} title="Email" style={iconBtnStyle}>✉</button>
        {c.status === 'Interview' && (
          <button type="button" onClick={() => onOpenAI({ mode: 'interview', contact: c })} title="Prep" style={{ ...iconBtnStyle, background: 'var(--s-interview-bg)', color: 'var(--s-interview)' }}>🎯</button>
        )}
      </div>

      <select
        title="Contact status"
        value={c.status}
        onChange={e => onStatusChange(e.target.value as ContactStatus)}
        className="w-full rounded-lg text-xs"
        style={{
          padding: '4px 6px',
          border: '1px solid var(--line)',
          background: 'var(--surface-alt)',
          color: 'var(--ink-soft)',
          fontFamily: 'var(--font-ibm-plex-mono)',
          fontSize: '10px',
          cursor: 'pointer',
        }}
      >
        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    </div>
  )
}

const iconBtnStyle: React.CSSProperties = {
  padding: '3px 6px',
  borderRadius: 6,
  border: 'none',
  background: 'var(--surface-alt)',
  cursor: 'pointer',
  fontSize: '12px',
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="fade-in flex flex-col items-center justify-center py-14 px-8 text-center gap-4">
      <div
        className="flex items-center justify-center rounded-2xl relative"
        style={{
          width: 60,
          height: 60,
          background: 'rgba(47,224,138,0.1)',
          border: '1px solid rgba(47,224,138,0.2)',
          fontSize: 26,
          boxShadow: '0 0 20px rgba(47,224,138,0.15)',
        }}
      >
        🎓
      </div>
      <div>
        <div className="font-semibold mb-1" style={{ color: 'var(--ink)', fontFamily: 'var(--font-space-grotesk)', fontSize: '14px' }}>
          No professors yet
        </div>
        <div style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '11px', lineHeight: 1.7 }}>
          Start building your outreach pipeline.<br />
          Add a professor or use Smart Paste.
        </div>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="rounded-xl px-6 py-2.5 text-sm font-medium transition-all"
        style={{
          background: 'rgba(47,224,138,0.15)',
          color: 'var(--accent-bright)',
          border: '1px solid rgba(47,224,138,0.35)',
          cursor: 'pointer',
          fontFamily: 'var(--font-space-grotesk)',
          boxShadow: '0 0 16px rgba(47,224,138,0.15)',
        }}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLElement
          el.style.background = 'rgba(47,224,138,0.25)'
          el.style.boxShadow = '0 0 24px rgba(47,224,138,0.3)'
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLElement
          el.style.background = 'rgba(47,224,138,0.15)'
          el.style.boxShadow = '0 0 16px rgba(47,224,138,0.15)'
        }}
      >
        + Add first professor
      </button>
    </div>
  )
}
