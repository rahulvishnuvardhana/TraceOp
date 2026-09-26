'use client'

import { useState } from 'react'
import type { Contact, Paper, Grant, UserProfile } from '@/lib/types'
import { findOverlaps } from '@/lib/overlap'
import { loadUserMemoryBlock } from '@/lib/memory'
import FitReadiness from './FitReadiness'

interface Props {
  contact: Contact
  onClose: () => void
  onUpdate: (patch: Partial<Contact>) => void
  profile: UserProfile
  allContacts?: Contact[]
  onTailorResume?: (contact: Contact) => void
}

const HIRING_CFG = {
  yes:     { label: 'Actively Hiring', color: '#10B981', bg: 'rgba(16,185,129,0.12)', dot: '#10B981' },
  maybe:   { label: 'Possibly Open',   color: '#F59E0B', bg: 'rgba(245,158,11,0.12)',  dot: '#F59E0B' },
  no:      { label: 'Not Hiring',      color: '#EF4444', bg: 'rgba(239,68,68,0.12)',   dot: '#EF4444' },
  unknown: { label: 'Unknown',         color: '#64748B', bg: 'rgba(100,116,139,0.12)', dot: '#64748B' },
}

function LinkChip({ href, label, icon }: { href: string; label: string; icon: string }) {
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 10px',
        borderRadius: 999,
        border: '1px solid var(--line-strong)',
        background: 'var(--surface-alt)',
        color: 'var(--ink-soft)',
        fontSize: '11px',
        fontFamily: 'var(--font-ibm-plex-mono)',
        textDecoration: 'none',
        transition: 'color 0.15s, border-color 0.15s, background 0.15s',
        whiteSpace: 'nowrap',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLAnchorElement
        el.style.color = 'var(--accent-bright)'
        el.style.borderColor = 'var(--accent)'
        el.style.background = 'var(--accent-soft)'
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLAnchorElement
        el.style.color = 'var(--ink-soft)'
        el.style.borderColor = 'var(--line-strong)'
        el.style.background = 'var(--surface-alt)'
      }}
    >
      <span>{icon}</span>
      {label}
    </a>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div
        style={{
          fontSize: '10px',
          fontFamily: 'var(--font-ibm-plex-mono)',
          color: 'var(--accent)',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          marginBottom: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <div style={{ height: 1, width: 16, background: 'var(--accent)', opacity: 0.5 }} />
        {title}
        <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
      </div>
      {children}
    </div>
  )
}

function EditableField({
  label, value, onChange, multiline = false, placeholder,
}: {
  label: string; value: string; onChange: (v: string) => void; multiline?: boolean; placeholder?: string
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  function commit() {
    onChange(draft)
    setEditing(false)
  }

  if (editing) {
    return (
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)', marginBottom: 3 }}>{label}</div>
        {multiline ? (
          <textarea
            autoFocus
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onBlur={commit}
            rows={4}
            style={{
              width: '100%',
              background: 'var(--surface-alt)',
              border: '1px solid var(--accent)',
              borderRadius: 8,
              color: 'var(--ink)',
              fontSize: '13px',
              fontFamily: 'var(--font-inter)',
              padding: '8px 10px',
              resize: 'vertical',
              outline: 'none',
              lineHeight: 1.55,
            }}
          />
        ) : (
          <input
            autoFocus
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={e => e.key === 'Enter' && commit()}
            placeholder={placeholder}
            style={{
              width: '100%',
              background: 'var(--surface-alt)',
              border: '1px solid var(--accent)',
              borderRadius: 8,
              color: 'var(--ink)',
              fontSize: '13px',
              fontFamily: 'var(--font-inter)',
              padding: '6px 10px',
              outline: 'none',
            }}
          />
        )}
      </div>
    )
  }

  return (
    <div
      style={{ marginBottom: 10, cursor: 'pointer' }}
      onClick={() => { setDraft(value); setEditing(true) }}
    >
      <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)', marginBottom: 2 }}>{label}</div>
      <div
        style={{
          fontSize: '13px',
          color: value ? 'var(--ink)' : 'var(--ink-muted)',
          lineHeight: 1.55,
          padding: '4px 6px',
          borderRadius: 6,
          border: '1px solid transparent',
          transition: 'border-color 0.12s, background 0.12s',
          minHeight: multiline ? 48 : 'auto',
          whiteSpace: multiline ? 'pre-wrap' : undefined,
        }}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLElement
          el.style.borderColor = 'var(--line-strong)'
          el.style.background = 'var(--surface-alt)'
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLElement
          el.style.borderColor = 'transparent'
          el.style.background = 'transparent'
        }}
      >
        {value || <span style={{ fontStyle: 'italic', opacity: 0.5 }}>{placeholder ?? 'Click to add…'}</span>}
      </div>
    </div>
  )
}

function PaperRow({
  paper, onChange, onRemove,
}: {
  paper: Paper; onChange: (p: Paper) => void; onRemove: () => void
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
      <input
        value={paper.title}
        onChange={e => onChange({ ...paper, title: e.target.value })}
        placeholder="Paper or project title"
        style={{
          flex: 1, minWidth: 0, background: 'var(--surface-alt)', border: '1px solid var(--line-strong)',
          borderRadius: 6, color: 'var(--ink)', fontSize: '12px', fontFamily: 'var(--font-inter)',
          padding: '5px 8px', outline: 'none',
        }}
      />
      <input
        value={paper.url}
        onChange={e => onChange({ ...paper, url: e.target.value })}
        placeholder="https://…"
        style={{
          width: 170, background: 'var(--surface-alt)', border: '1px solid var(--line-strong)',
          borderRadius: 6, color: 'var(--ink-soft)', fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)',
          padding: '5px 8px', outline: 'none',
        }}
      />
      {paper.url && (
        <a
          href={paper.url}
          target="_blank"
          rel="noopener noreferrer"
          title="Open publication"
          style={{
            flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 26, height: 26, borderRadius: 6, border: '1px solid var(--accent)',
            color: 'var(--accent-bright)', background: 'var(--accent-soft)', textDecoration: 'none', fontSize: '12px',
          }}
        >
          ↗
        </a>
      )}
      <button
        onClick={onRemove}
        title="Remove"
        style={{
          flexShrink: 0, width: 26, height: 26, borderRadius: 6, border: '1px solid var(--line)',
          background: 'none', color: 'var(--ink-muted)', cursor: 'pointer', fontSize: '14px', lineHeight: 1,
        }}
      >
        ×
      </button>
    </div>
  )
}

const AGENCY_COLOR: Record<string, string> = {
  NSF: '#2563EB',
}

function GrantRow({ grant }: { grant: Grant }) {
  const color = AGENCY_COLOR[grant.agency] ?? '#7C3AED'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, padding: '6px 8px', borderRadius: 6, background: 'var(--surface-alt)', border: '1px solid var(--line-strong)' }}>
      <span
        style={{
          flexShrink: 0, padding: '2px 8px', borderRadius: 999, fontSize: '10px', fontWeight: 700,
          fontFamily: 'var(--font-ibm-plex-mono)', color: '#fff', background: color,
        }}
      >
        {grant.agency}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '12px', color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {grant.title}
        </div>
        <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)' }}>
          {[grant.amount, [grant.startDate, grant.endDate].filter(Boolean).join(' – ')].filter(Boolean).join(' · ')}
        </div>
      </div>
      {grant.url && (
        <a
          href={grant.url}
          target="_blank"
          rel="noopener noreferrer"
          title="Open grant record"
          style={{
            flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 24, height: 24, borderRadius: 6, border: '1px solid var(--accent)',
            color: 'var(--accent-bright)', background: 'var(--accent-soft)', textDecoration: 'none', fontSize: '11px',
          }}
        >
          ↗
        </a>
      )}
    </div>
  )
}

export default function ProfessorCard({ contact: c, onClose, onUpdate, profile, allContacts = [], onTailorResume }: Props) {
  const hiring = HIRING_CFG[c.isHiring ?? 'unknown']
  const [pitchLoading, setPitchLoading] = useState(false)
  const [pitchError, setPitchError] = useState<string | null>(null)
  const [discoveryLoading, setDiscoveryLoading] = useState(false)
  const [discoveryError, setDiscoveryError] = useState<string | null>(null)
  const [discoveryNote, setDiscoveryNote] = useState<string | null>(null)
  const [grantsLoading, setGrantsLoading] = useState(false)
  const [grantsError, setGrantsError] = useState<string | null>(null)
  const [grantsNote, setGrantsNote] = useState<string | null>(null)

  function patch<K extends keyof Contact>(key: K, val: Contact[K]) {
    onUpdate({ [key]: val } as Partial<Contact>)
  }

  function updatePaper(idx: number, next: Paper) {
    const papers = c.recentPapers.map((p, i) => (i === idx ? next : p))
    patch('recentPapers', papers)
  }

  function removePaper(idx: number) {
    patch('recentPapers', c.recentPapers.filter((_, i) => i !== idx))
  }

  function addPaper() {
    patch('recentPapers', [...c.recentPapers, { title: '', url: '' }])
  }

  async function generatePitch() {
    setPitchLoading(true)
    setPitchError(null)
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'pitch', contact: c, profile, memory: loadUserMemoryBlock(`${c.area} ${c.dept} ${c.name} pitch`) }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? `Server error ${res.status}`)
      }
      const text = await res.text()
      patch('pitchAngle', text.trim())
    } catch (e) {
      setPitchError((e as Error).message)
    } finally {
      setPitchLoading(false)
    }
  }

  async function pullResearchDiscovery() {
    if (!c.name.trim()) {
      setDiscoveryError('Add the professor\'s name first.')
      return
    }
    setDiscoveryLoading(true)
    setDiscoveryError(null)
    setDiscoveryNote(null)
    try {
      const res = await fetch('/api/research-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: c.name }),
      })
      const data = await res.json()
      if (!res.ok || !data.matched) {
        throw new Error(data.error ?? `No OpenAlex record found for "${c.name}"`)
      }

      const existingTitles = new Set(c.recentPapers.map(p => p.title.toLowerCase()))
      const newPapers: Paper[] = (data.papers ?? []).filter((p: Paper) => !existingTitles.has(p.title.toLowerCase()))

      onUpdate({
        recentPapers: [...c.recentPapers, ...newPapers].slice(0, 10),
        collaborators: (data.collaborators ?? []).join(', '),
        citationStats: `${data.worksCount} works · ${data.citedByCount.toLocaleString()} citations`,
        topicKeywords: (data.topics ?? []).join(', '),
      })

      setDiscoveryNote(
        data.confidence === 'low'
          ? `Matched "${data.authorName}" on OpenAlex — low confidence (no Northeastern affiliation found), verify this is the right person.`
          : `Pulled from OpenAlex · ${newPapers.length} new paper${newPapers.length !== 1 ? 's' : ''} added`
      )
    } catch (e) {
      setDiscoveryError((e as Error).message)
    } finally {
      setDiscoveryLoading(false)
    }
  }

  async function pullGrants() {
    if (!c.name.trim()) {
      setGrantsError('Add the professor\'s name first.')
      return
    }
    setGrantsLoading(true)
    setGrantsError(null)
    setGrantsNote(null)
    try {
      const res = await fetch('/api/grants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: c.name }),
      })
      const data = await res.json()
      if (!res.ok || !data.matched) {
        throw new Error(data.error ?? `No NSF or NIH grants found for "${c.name}"`)
      }

      const existingTitles = new Set((c.grants ?? []).map(g => g.title.toLowerCase()))
      const newGrants: Grant[] = (data.grants ?? []).filter((g: Grant) => !existingTitles.has(g.title.toLowerCase()))

      onUpdate({ grants: [...(c.grants ?? []), ...newGrants].slice(0, 15) })
      setGrantsNote(`Pulled from NSF + NIH · ${newGrants.length} new grant${newGrants.length !== 1 ? 's' : ''} added`)
    } catch (e) {
      setGrantsError((e as Error).message)
    } finally {
      setGrantsLoading(false)
    }
  }

  const overlaps = findOverlaps(c, allContacts)

  const initials = c.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('')
  const avatarColors = ['#2563EB', '#7C3AED', '#0369A1', '#047857', '#B45309', '#C05B20']
  const avatarBg = avatarColors[c.name.charCodeAt(0) % avatarColors.length] ?? '#7C3AED'

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(4,4,15,0.82)',
        backdropFilter: 'blur(8px)',
        padding: '16px',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 780,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 20,
          border: '1px solid rgba(47,224,138,0.30)',
          background: '#0A0918',
          boxShadow: '0 0 60px rgba(47,224,138,0.18), 0 24px 64px rgba(0,0,0,0.7)',
          overflow: 'hidden',
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            padding: '20px 24px',
            background: 'linear-gradient(135deg, #0D0B1E 0%, #130A2A 100%)',
            borderBottom: '1px solid rgba(47,224,138,0.20)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            {/* Avatar */}
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                background: avatarBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-space-grotesk)',
                fontWeight: 700,
                fontSize: '18px',
                color: '#fff',
                flexShrink: 0,
                boxShadow: '0 0 16px rgba(47,224,138,0.25)',
              }}
            >
              {initials || '?'}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h2
                  style={{
                    fontFamily: 'var(--font-space-grotesk)',
                    fontSize: '20px',
                    fontWeight: 700,
                    color: 'var(--ink)',
                    margin: 0,
                  }}
                >
                  {c.name || 'Unnamed Professor'}
                </h2>
                {/* Hiring badge */}
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '2px 9px',
                    borderRadius: 999,
                    background: hiring.bg,
                    color: hiring.color,
                    fontSize: '10px',
                    fontFamily: 'var(--font-ibm-plex-mono)',
                    fontWeight: 600,
                    letterSpacing: '0.04em',
                  }}
                >
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: hiring.dot, display: 'inline-block' }} />
                  {hiring.label}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                {c.dept && (
                  <span style={{ fontSize: '12px', color: 'var(--accent-bright)', fontFamily: 'var(--font-ibm-plex-mono)' }}>
                    {c.dept}
                  </span>
                )}
                {c.area && (
                  <span style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>· {c.area}</span>
                )}
                {c.labName && (
                  <span style={{ fontSize: '12px', color: 'var(--gold)', fontFamily: 'var(--font-ibm-plex-mono)' }}>
                    {c.labName}
                  </span>
                )}
              </div>

              {/* Quick links row */}
              <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                {c.email && (
                  <LinkChip href={`mailto:${c.email}`} label={c.email} icon="✉" />
                )}
                <LinkChip href={c.facultyPage} label="Faculty Page" icon="🏫" />
                <LinkChip href={c.linkedinUrl} label="LinkedIn" icon="in" />
                <LinkChip href={c.githubUrl} label="GitHub" icon="⌥" />
                <LinkChip href={c.googleScholar} label="Scholar" icon="◈" />
                <LinkChip href={c.labWebsite} label="Lab Site" icon="⬡" />
              </div>
            </div>

            {/* Close */}
            <button
              onClick={onClose}
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                border: 'none',
                background: 'none',
                color: 'var(--ink-muted)',
                fontSize: '20px',
                lineHeight: 1,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--ink)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--ink-muted)' }}
            >
              ×
            </button>
          </div>
        </div>

        {/* ── Scrollable body ── */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
          }}
        >
          {/* Fit & Readiness — the quick analysis to do before reaching out */}
          <Section title="Fit & Readiness">
            <FitReadiness contact={c} profile={profile} />
          </Section>

          {/* Research Summary */}
          <Section title="Research Summary">
            <EditableField
              label=""
              value={c.researchSummary}
              onChange={v => patch('researchSummary', v)}
              multiline
              placeholder="Paste faculty page text to auto-extract, or write a summary here…"
            />
          </Section>

          {/* Hiring Status */}
          <Section title="Hiring Status">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
              {(['yes', 'maybe', 'no', 'unknown'] as const).map(val => {
                const cfg = HIRING_CFG[val]
                const active = c.isHiring === val
                return (
                  <button
                    key={val}
                    onClick={() => patch('isHiring', val)}
                    style={{
                      padding: '4px 12px',
                      borderRadius: 999,
                      border: `1px solid ${active ? cfg.color : 'var(--line)'}`,
                      background: active ? cfg.bg : 'none',
                      color: active ? cfg.color : 'var(--ink-muted)',
                      fontSize: '11px',
                      fontFamily: 'var(--font-ibm-plex-mono)',
                      cursor: 'pointer',
                      transition: 'all 0.12s',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {cfg.label}
                  </button>
                )
              })}
            </div>
            <EditableField
              label="Hiring note (exact quote or paraphrase)"
              value={c.hiringNote}
              onChange={v => patch('hiringNote', v)}
              placeholder="e.g. 'Looking for motivated PhD students in ML for Fall 2025'"
            />
          </Section>

          {/* Recent Papers */}
          <Section title="Recent Papers">
            {c.recentPapers.length === 0 && (
              <div style={{ fontSize: '12px', color: 'var(--ink-muted)', fontStyle: 'italic', marginBottom: 8 }}>
                No papers yet — Smart Paste a faculty/lab page to auto-fill, or add one manually.
              </div>
            )}
            {c.recentPapers.map((p, i) => (
              <PaperRow key={i} paper={p} onChange={next => updatePaper(i, next)} onRemove={() => removePaper(i)} />
            ))}
            <button
              onClick={addPaper}
              style={{
                marginTop: 2, padding: '4px 10px', borderRadius: 6, border: '1px dashed var(--line-strong)',
                background: 'none', color: 'var(--ink-soft)', fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)', cursor: 'pointer',
              }}
            >
              + Add paper
            </button>
          </Section>

          {/* Research Discovery — OpenAlex */}
          <Section title="Research Discovery">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                Pulls real grant-adjacent output data — publication count, citations, research topics, and frequent co-authors — from OpenAlex, a free open scholarly index.
              </div>
              <button
                onClick={pullResearchDiscovery}
                disabled={discoveryLoading}
                style={{
                  flexShrink: 0, padding: '5px 12px', borderRadius: 8, border: '1px solid rgba(47,224,138,0.35)',
                  background: discoveryLoading ? 'var(--surface-alt)' : 'var(--line)',
                  color: 'var(--accent-bright)', fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)',
                  cursor: discoveryLoading ? 'default' : 'pointer', opacity: discoveryLoading ? 0.6 : 1, whiteSpace: 'nowrap',
                }}
              >
                {discoveryLoading ? 'Fetching…' : '🔬 Pull from OpenAlex'}
              </button>
            </div>
            {discoveryError && (
              <div style={{ fontSize: '11px', color: 'var(--danger)', marginBottom: 8 }}>{discoveryError}</div>
            )}
            {discoveryNote && (
              <div style={{ fontSize: '11px', color: 'var(--accent-bright)', marginBottom: 8 }}>{discoveryNote}</div>
            )}
            {c.citationStats && (
              <div style={{ fontSize: '12px', color: 'var(--ink)', marginBottom: 6, fontFamily: 'var(--font-ibm-plex-mono)' }}>
                {c.citationStats}
              </div>
            )}
            {c.topicKeywords && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {c.topicKeywords.split(',').map(t => t.trim()).filter(Boolean).map((topic, i) => (
                  <span
                    key={i}
                    style={{
                      padding: '2px 9px', borderRadius: 999, background: 'var(--accent-soft)',
                      color: 'var(--accent-bright)', fontSize: '10px', fontFamily: 'var(--font-ibm-plex-mono)',
                    }}
                  >
                    {topic}
                  </span>
                ))}
              </div>
            )}
            <EditableField
              label="Frequent collaborators (from co-authored papers)"
              value={c.collaborators}
              onChange={v => patch('collaborators', v)}
              placeholder="Auto-fills after pulling from OpenAlex"
            />
            {overlaps.map(({ contact: other, sharedCollaborator }) => (
              <div
                key={other.id}
                style={{
                  marginTop: 6, padding: '8px 10px', borderRadius: 8,
                  background: 'var(--accent-soft)', border: '1px solid var(--line-strong)',
                  fontSize: '11px', color: 'var(--ink)', lineHeight: 1.5,
                }}
              >
                🤝 You&apos;re also tracking <strong>{other.name}</strong>, who has collaborated with {sharedCollaborator} — consider asking for an introduction.
              </div>
            ))}
          </Section>

          {/* Grants */}
          <Section title="Grants">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                Pulls active/recent funded awards from NSF Award Search and NIH RePORTER — free, official government data.
              </div>
              <button
                onClick={pullGrants}
                disabled={grantsLoading}
                style={{
                  flexShrink: 0, padding: '5px 12px', borderRadius: 8, border: '1px solid rgba(47,224,138,0.35)',
                  background: grantsLoading ? 'var(--surface-alt)' : 'var(--line)',
                  color: 'var(--accent-bright)', fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)',
                  cursor: grantsLoading ? 'default' : 'pointer', opacity: grantsLoading ? 0.6 : 1, whiteSpace: 'nowrap',
                }}
              >
                {grantsLoading ? 'Fetching…' : '💰 Pull Grants (NSF + NIH)'}
              </button>
            </div>
            {grantsError && (
              <div style={{ fontSize: '11px', color: 'var(--danger)', marginBottom: 8 }}>{grantsError}</div>
            )}
            {grantsNote && (
              <div style={{ fontSize: '11px', color: 'var(--accent-bright)', marginBottom: 8 }}>{grantsNote}</div>
            )}
            {(!c.grants || c.grants.length === 0) && !grantsError && (
              <div style={{ fontSize: '12px', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                No grants pulled yet.
              </div>
            )}
            {(c.grants ?? []).map((g, i) => <GrantRow key={i} grant={g} />)}
          </Section>

          {/* Pitch Angle */}
          <Section title="Pitch Angle for You">
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              {onTailorResume && (
                <button
                  onClick={() => onTailorResume(c)}
                  style={{
                    padding: '5px 12px', borderRadius: 8, border: '1px solid var(--line-strong)',
                    background: 'var(--surface-alt)', color: 'var(--ink)', fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)',
                    cursor: 'pointer',
                  }}
                >
                  📄 Tailor Resume
                </button>
              )}
              <button
                onClick={generatePitch}
                disabled={pitchLoading}
                style={{
                  padding: '5px 12px', borderRadius: 8, border: '1px solid rgba(47,224,138,0.35)',
                  background: pitchLoading ? 'var(--surface-alt)' : 'var(--line)',
                  color: 'var(--accent-bright)', fontSize: '11px', fontFamily: 'var(--font-ibm-plex-mono)',
                  cursor: pitchLoading ? 'default' : 'pointer', opacity: pitchLoading ? 0.6 : 1,
                }}
              >
                {pitchLoading ? 'Generating…' : '✨ Generate Pitch'}
              </button>
            </div>
            {pitchError && (
              <div style={{ fontSize: '11px', color: 'var(--danger)', marginBottom: 6 }}>{pitchError}</div>
            )}
            <EditableField
              label="How you'll connect your background to their work"
              value={c.pitchAngle}
              onChange={v => patch('pitchAngle', v)}
              multiline
              placeholder="e.g. Your NLP course project aligns with their question-answering research — mention X and Y papers directly… or click Generate Pitch above."
            />
          </Section>

          {/* Links / URLs */}
          <Section title="Profile Links">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
              <EditableField label="Faculty Page URL" value={c.facultyPage} onChange={v => patch('facultyPage', v)} placeholder="https://coe.northeastern.edu/..." />
              <EditableField label="LinkedIn URL" value={c.linkedinUrl} onChange={v => patch('linkedinUrl', v)} placeholder="https://linkedin.com/in/..." />
              <EditableField label="Google Scholar URL" value={c.googleScholar} onChange={v => patch('googleScholar', v)} placeholder="https://scholar.google.com/..." />
              <EditableField label="GitHub URL" value={c.githubUrl} onChange={v => patch('githubUrl', v)} placeholder="https://github.com/..." />
              <EditableField label="Lab Name" value={c.labName} onChange={v => patch('labName', v)} placeholder="e.g. Distributed AI Lab" />
              <EditableField label="Lab Website" value={c.labWebsite} onChange={v => patch('labWebsite', v)} placeholder="https://lab.northeastern.edu/..." />
            </div>
          </Section>

          {/* Notes */}
          <Section title="Your Notes">
            <EditableField
              label="Personal notes, follow-up reminders, conversation history"
              value={c.notes ?? ''}
              onChange={v => patch('notes', v)}
              multiline
              placeholder="Add any personal notes here…"
            />
          </Section>
        </div>

        {/* ── Footer ── */}
        <div
          style={{
            padding: '12px 24px',
            borderTop: '1px solid var(--line)',
            background: 'var(--surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: '11px', color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)' }}>
            All edits save automatically · Click any field to edit
          </span>
          <button
            onClick={onClose}
            style={{
              padding: '6px 16px',
              borderRadius: 8,
              border: '1px solid var(--line-strong)',
              background: 'none',
              color: 'var(--ink-soft)',
              fontSize: '12px',
              fontFamily: 'var(--font-ibm-plex-mono)',
              cursor: 'pointer',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-bright)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--line-strong)'; (e.currentTarget as HTMLElement).style.color = 'var(--ink-soft)' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
