'use client'

import { useState, useEffect } from 'react'
import { useTrackerState } from '@/lib/storage'
import { daysSinceStart, fmtDate, TOTAL_DAYS } from '@/lib/utils'
import { appendLog } from '@/lib/log'
import type { Contact, AIContext, UserProfile } from '@/lib/types'
import DayPanel from './DayPanel'
import ContactsTable from './ContactsTable'
import AIDrawer from './AIDrawer'
import ProfileModal from './ProfileModal'
import LogViewer from './LogViewer'
import PipelineStats from './PipelineStats'
import ResumeBuilder from './ResumeBuilder'
import ProfessorCard from './ProfessorCard'

export default function Tracker() {
  const { state, update, reset, addContact, saveStatus } = useTrackerState()
  const [aiOpen, setAiOpen] = useState(false)
  const [aiContext, setAiContext] = useState<AIContext | null>(null)
  const [showProfile, setShowProfile] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [resumeOpen, setResumeOpen] = useState(false)
  const [profileContact, setProfileContact] = useState<Contact | null>(null)

  // Log session start once per mount
  useEffect(() => {
    appendLog({ type: 'session_start' })
  }, [])

  if (!state) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ color: 'var(--ink-soft)' }}>
        <span style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '13px' }}>Loading…</span>
      </div>
    )
  }

  const todayDay = daysSinceStart(state.startDate)
  const viewDay = state.viewDay
  const dayData = state.days[viewDay]

  // Progress
  let totalTasks = 0, doneTasks = 0
  for (let i = 1; i <= TOTAL_DAYS; i++) {
    const d = state.days[i]
    if (!d) continue
    d.tasks.forEach(t => { totalTasks++; if (t.done) doneTasks++ })
  }
  const progressPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0

  function openAI(ctx: AIContext) {
    setAiContext(ctx)
    setAiOpen(true)
  }

  function handleToggleTask(idx: number, done: boolean) {
    const task = dayData.tasks[idx]
    update(s => {
      const tasks = [...s.days[viewDay].tasks]
      tasks[idx] = { ...tasks[idx], done }
      return { ...s, days: { ...s.days, [viewDay]: { ...s.days[viewDay], tasks } } }
    })
    appendLog({
      type: done ? 'task_done' : 'task_undone',
      day: viewDay,
      task: task.text,
    })
  }

  function handleNotesChange(notes: string) {
    update(s => ({ ...s, days: { ...s.days, [viewDay]: { ...s.days[viewDay], notes } } }))
  }

  function handleNotesSave() {
    appendLog({ type: 'note_saved', day: viewDay })
  }

  function handleContactUpdate(id: string, patch: Partial<Contact>) {
    const existing = state!.contacts.find(c => c.id === id)
    if (patch.status && existing && patch.status !== existing.status) {
      appendLog({
        type: 'contact_status_changed',
        contact: existing.name || 'unnamed',
        from: existing.status,
        to: patch.status,
      })
    }
    update(s => ({
      ...s,
      contacts: s.contacts.map(c => (c.id === id ? { ...c, ...patch } : c)),
    }))
  }

  function handleContactDelete(id: string) {
    const c = state!.contacts.find(c => c.id === id)
    appendLog({ type: 'contact_deleted', contact: c?.name || 'unnamed' })
    update(s => ({ ...s, contacts: s.contacts.filter(c => c.id !== id) }))
  }

  function handleAddContact(): string {
    appendLog({ type: 'contact_added' })
    return addContact()
  }

  function handleProfileSave(profile: UserProfile) {
    update(s => ({ ...s, profile, profileSetup: true }))
    appendLog({ type: 'profile_saved' })
    setShowProfile(false)
  }

  function handleReset() {
    if (confirm('Reset all tracker data? This clears tasks, notes, contacts, and profile.')) {
      appendLog({ type: 'tracker_reset' })
      reset()
    }
  }

  // Export contacts as CSV
  function exportContactsCSV() {
    const headers = ['Name', 'Dept', 'Area', 'Email', 'Status', 'Emailed At']
    const rows = state!.contacts.map(c => [
      c.name, c.dept, c.area, c.email, c.status, c.emailedAt ?? '',
    ])
    const csv = [headers, ...rows]
      .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    downloadFile(csv, `contacts-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv')
  }

  // Export full state as JSON
  function exportStateJSON() {
    downloadFile(
      JSON.stringify(state, null, 2),
      `tracker-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    )
  }

  function downloadFile(content: string, filename: string, type: string) {
    const blob = new Blob([content], { type })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const daysLeft = TOTAL_DAYS - viewDay

  // Save status display
  const saveLabel = {
    idle: 'All changes saved.',
    saving: 'Saving…',
    saved: 'Saved ✓',
  }[saveStatus] ?? 'All changes saved.'

  const saveColor = {
    idle: 'var(--ink-muted)',
    saving: 'var(--ink-soft)',
    saved: 'var(--done)',
  }[saveStatus] ?? 'var(--ink-muted)'

  return (
    <div className="min-h-screen py-6 px-4" style={{ background: 'var(--bg)' }}>
      <div className="max-w-5xl mx-auto flex flex-col gap-4">

        {/* === Header === */}
        <div
          className="rounded-2xl flex justify-between items-center flex-wrap gap-6 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #04040F 0%, #0B0620 55%, #04040F 100%)',
            color: 'var(--ink)',
            padding: '28px 32px',
            border: '1px solid rgba(139,92,246,0.25)',
            boxShadow: '0 0 40px rgba(139,92,246,0.12), 0 8px 32px rgba(0,0,0,0.6)',
          }}
        >
          {/* Dot grid */}
          <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, rgba(139,92,246,0.1) 1px, transparent 1px)', backgroundSize: '26px 26px' }} />
          {/* Glow */}
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 70% 50%, rgba(139,92,246,0.15) 0%, rgba(245,158,11,0.05) 55%, transparent 75%)' }} />
          {/* Top highlight */}
          <div className="absolute top-0 left-0 right-0 pointer-events-none" style={{ height: 1, background: 'linear-gradient(90deg, transparent, rgba(139,92,246,0.6) 50%, transparent)' }} />

          {/* Logo block */}
          <div className="flex items-center gap-5 relative">
            {/* (logo mark removed) */}
            <div style={{ display: 'none' }}>
              <svg viewBox="0 0 80 110" fill="none" width="66" height="76" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="vg" x1="40" y1="2" x2="40" y2="108" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E0D7FF" />
                    <stop offset="28%" stopColor="#A78BFA" />
                    <stop offset="70%" stopColor="#7C3AED" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                  <radialGradient id="orb-bg" cx="42%" cy="38%" r="58%">
                    <stop offset="0%" stopColor="#1E1040" />
                    <stop offset="100%" stopColor="#07070F" />
                  </radialGradient>
                  <filter id="tip-glow" x="-80%" y="-80%" width="260%" height="260%">
                    <feGaussianBlur stdDeviation="2.5" result="b" />
                    <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>

                {/* ── Peacock feathers – LEFT ── */}
                <path d="M23 42 Q2 24 6 4"   stroke="rgba(139,92,246,0.58)" strokeWidth="1.0" fill="none" strokeLinecap="round" />
                <path d="M20 50 Q0 36 4 14"  stroke="rgba(139,92,246,0.46)" strokeWidth="0.85" fill="none" strokeLinecap="round" />
                <path d="M20 57 Q0 54 3 34"  stroke="rgba(139,92,246,0.40)" strokeWidth="0.80" fill="none" strokeLinecap="round" />
                <path d="M22 65 Q3 72 8 90"  stroke="rgba(139,92,246,0.38)" strokeWidth="0.80" fill="none" strokeLinecap="round" />
                <path d="M25 70 Q8 84 13 100" stroke="rgba(139,92,246,0.30)" strokeWidth="0.70" fill="none" strokeLinecap="round" />
                <path d="M26 40 Q13 18 18 2" stroke="rgba(167,139,250,0.36)" strokeWidth="0.70" fill="none" strokeLinecap="round" />
                <path d="M26 68 Q13 82 18 100" stroke="rgba(167,139,250,0.28)" strokeWidth="0.65" fill="none" strokeLinecap="round" />

                {/* ── Peacock feathers – RIGHT ── */}
                <path d="M57 42 Q78 24 74 4"   stroke="rgba(139,92,246,0.58)" strokeWidth="1.0" fill="none" strokeLinecap="round" />
                <path d="M60 50 Q80 36 76 14"  stroke="rgba(139,92,246,0.46)" strokeWidth="0.85" fill="none" strokeLinecap="round" />
                <path d="M60 57 Q80 54 77 34"  stroke="rgba(139,92,246,0.40)" strokeWidth="0.80" fill="none" strokeLinecap="round" />
                <path d="M58 65 Q77 72 72 90"  stroke="rgba(139,92,246,0.38)" strokeWidth="0.80" fill="none" strokeLinecap="round" />
                <path d="M55 70 Q72 84 67 100" stroke="rgba(139,92,246,0.30)" strokeWidth="0.70" fill="none" strokeLinecap="round" />
                <path d="M54 40 Q67 18 62 2"  stroke="rgba(167,139,250,0.36)" strokeWidth="0.70" fill="none" strokeLinecap="round" />
                <path d="M54 68 Q67 82 62 100" stroke="rgba(167,139,250,0.28)" strokeWidth="0.65" fill="none" strokeLinecap="round" />

                {/* ── Vel blade tip (triangular arrowhead) ── */}
                <path d="M40 3 L29 24 L40 30 L51 24 Z" fill="url(#vg)" filter="url(#tip-glow)" />
                {/* Blade inner facet */}
                <path d="M40 3 L34 19 L40 24 L46 19 Z" fill="rgba(255,255,255,0.16)" />
                {/* Blade center ridge */}
                <line x1="40" y1="5" x2="40" y2="28" stroke="rgba(255,255,255,0.14)" strokeWidth="0.7" />
                {/* Tip glow */}
                <circle cx="40" cy="4" r="2.5" fill="#C4B5FD" opacity="0.45" filter="url(#tip-glow)" />

                {/* ── Neck connector blade → orb ── */}
                <path d="M35 28 L33 33 A20 20 0 0 0 47 33 L45 28 Z"
                  fill="rgba(100,70,200,0.28)" stroke="rgba(139,92,246,0.50)" strokeWidth="0.6" />

                {/* ── Orb (main sphere) ── */}
                <circle cx="40" cy="53" r="20" fill="url(#orb-bg)" stroke="url(#vg)" strokeWidth="1.4" />
                <circle cx="40" cy="53" r="17.5" fill="none" stroke="rgba(139,92,246,0.14)" strokeWidth="0.6" />

                {/* ── Eye of Ra inside orb ── */}
                {/* Almond eye outline */}
                <path d="M23 53 C27 44 53 44 57 53 C53 62 27 62 23 53 Z"
                  fill="none" stroke="#A78BFA" strokeWidth="1.0" />
                {/* Iris */}
                <circle cx="40" cy="53" r="7.5" fill="#100828" stroke="#8B5CF6" strokeWidth="0.9" />
                {/* Pupil */}
                <circle cx="40" cy="53" r="4" fill="#5B21B6" />
                {/* Deep pupil */}
                <circle cx="40" cy="53" r="2" fill="#07070F" />
                {/* Specular highlight */}
                <circle cx="38.5" cy="51.5" r="1.1" fill="rgba(255,255,255,0.58)" />
                {/* Ra tail — right curl */}
                <path d="M57 53 Q63 56 62 62 Q60 65 57 63"
                  stroke="#A78BFA" strokeWidth="0.85" fill="none" strokeLinecap="round" />
                {/* Ra teardrop mark — lower left */}
                <path d="M24 55 Q21 62 25 67"
                  stroke="#A78BFA" strokeWidth="0.78" fill="none" strokeLinecap="round" />

                {/* ── Staff ── */}
                {/* Top connector ring */}
                <path d="M36 73 L34 77 L46 77 L44 73 Z"
                  fill="rgba(139,92,246,0.30)" stroke="rgba(139,92,246,0.55)" strokeWidth="0.6" />
                {/* Shaft */}
                <rect x="38" y="77" width="4" height="18" rx="1.5" fill="url(#vg)" opacity="0.78" />
                {/* Gold diamond gem */}
                <path d="M40 80 L44 84.5 L40 89 L36 84.5 Z" fill="#F59E0B" stroke="rgba(255,210,50,0.4)" strokeWidth="0.5" />
                {/* Purple diamond gem */}
                <path d="M40 90 L43 93.5 L40 97 L37 93.5 Z" fill="#8B5CF6" stroke="rgba(139,92,246,0.45)" strokeWidth="0.5" />
                {/* Band lines */}
                <line x1="37" y1="81.5" x2="43" y2="81.5" stroke="rgba(245,158,11,0.40)" strokeWidth="0.5" />
                <line x1="37" y1="97.5" x2="43" y2="97.5" stroke="rgba(139,92,246,0.40)" strokeWidth="0.5" />
                {/* Bottom pointed tip */}
                <path d="M37 98 L40 108 L43 98 Z" fill="url(#vg)" />
              </svg>
            </div>

            <div>
              {/* Wordmark */}
              <div className="flex items-baseline gap-2 leading-none">
                <span
                  className="font-bold"
                  style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '60px', letterSpacing: '-0.04em', color: '#E2E8F0', lineHeight: 1 }}
                >
                  Vel
                </span>
                <span
                  className="font-bold"
                  style={{
                    fontFamily: 'var(--font-space-grotesk)',
                    fontSize: '60px',
                    letterSpacing: '-0.04em',
                    lineHeight: 1,
                    background: 'linear-gradient(135deg, #A78BFA 0%, #F59E0B 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Eye
                </span>
              </div>
              {/* Subtitle */}
              <div
                style={{
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '13px',
                  color: 'rgba(148,163,184,0.7)',
                  letterSpacing: '0.06em',
                  marginTop: 6,
                }}
              >
                A search for growth.
              </div>
            </div>
          </div>

          {/* Right: day counter + actions */}
          <div className="flex items-center gap-6 shrink-0 relative">
            <div className="text-center">
              <div
                className="font-bold tabular-nums leading-none"
                style={{
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '48px',
                  letterSpacing: '-0.04em',
                  background: 'linear-gradient(180deg, #E2E8F0 40%, rgba(139,92,246,0.55) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {String(viewDay).padStart(2, '0')}
              </div>
              <div style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px', color: 'rgba(139,92,246,0.5)', letterSpacing: '0.1em', marginTop: 3 }}>
                OF {TOTAL_DAYS}
              </div>
            </div>

            <div style={{ width: 1, height: 48, background: 'rgba(139,92,246,0.2)' }} />

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                style={{ padding: '7px 18px', borderRadius: 8, background: 'rgba(139,92,246,0.1)', color: '#C4B5FD', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '11px', border: '1px solid rgba(139,92,246,0.3)', cursor: 'pointer', transition: 'background 0.15s, box-shadow 0.15s', letterSpacing: '0.05em' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(139,92,246,0.22)'; el.style.boxShadow = '0 0 14px rgba(139,92,246,0.3)' }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(139,92,246,0.1)'; el.style.boxShadow = 'none' }}
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => setResumeOpen(true)}
                style={{ padding: '7px 18px', borderRadius: 8, background: 'rgba(245,158,11,0.15)', color: '#FCD34D', fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '11px', border: '1px solid rgba(245,158,11,0.35)', cursor: 'pointer', transition: 'background 0.15s, box-shadow 0.15s', letterSpacing: '0.05em' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(245,158,11,0.25)'; el.style.boxShadow = '0 0 14px rgba(245,158,11,0.25)' }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(245,158,11,0.15)'; el.style.boxShadow = 'none' }}
              >
                Resume AI
              </button>
            </div>
          </div>
        </div>

        {/* === Pipeline stats === */}
        <PipelineStats contacts={state.contacts} doneTasks={doneTasks} totalTasks={totalTasks} />

        {/* === Today's Tasks + Notes (full width, side-by-side internally) === */}
        <DayPanel
          viewDay={viewDay}
          dayData={dayData}
          todayDay={todayDay}
          onPrev={() => update(s => ({ ...s, viewDay: Math.max(1, s.viewDay - 1) }))}
          onNext={() => update(s => ({ ...s, viewDay: Math.min(TOTAL_DAYS, s.viewDay + 1) }))}
          onToggleTask={handleToggleTask}
          onNotesChange={handleNotesChange}
          onNotesSave={handleNotesSave}
          onOpenAI={openAI}
        />

        {/* === Outreach Tracker (full width) === */}
        <ContactsTable
          contacts={state.contacts}
          onUpdate={handleContactUpdate}
          onDelete={handleContactDelete}
          onAdd={handleAddContact}
          onOpenAI={openAI}
          onViewProfile={c => setProfileContact(c)}
          apiKey={state.profile.apiKey}
        />

        {/* === Log viewer === */}
        <LogViewer isOpen={logOpen} onToggle={() => setLogOpen(p => !p)} />

        {/* === Footer === */}
        <div className="flex flex-wrap justify-between items-center gap-3 pb-2">
          <span
            className="text-xs flex items-center gap-1.5"
            style={{ color: saveColor, fontFamily: 'var(--font-ibm-plex-mono)' }}
          >
            {saveStatus === 'saving' && (
              <span style={{ display: 'inline-block', width: 8, height: 8, border: '1.5px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            )}
            {saveLabel}
          </span>

          <div className="flex gap-2 flex-wrap">
            {[
              { label: 'Export CSV', onClick: exportContactsCSV },
              { label: 'Backup JSON', onClick: exportStateJSON },
            ].map(btn => (
              <button
                key={btn.label}
                onClick={btn.onClick}
                className="text-xs px-3 py-1.5 rounded-lg transition-all"
                style={{
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  border: '1px solid var(--line)',
                  color: 'var(--ink-muted)',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement
                  el.style.borderColor = 'rgba(139,92,246,0.4)'
                  el.style.color = 'var(--accent-bright)'
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement
                  el.style.borderColor = 'var(--line)'
                  el.style.color = 'var(--ink-muted)'
                }}
              >
                {btn.label}
              </button>
            ))}
            <button
              onClick={handleReset}
              className="text-xs px-3 py-1.5 rounded-lg transition-all"
              style={{
                fontFamily: 'var(--font-ibm-plex-mono)',
                border: '1px solid rgba(239,68,68,0.2)',
                color: 'var(--danger)',
                background: 'transparent',
                cursor: 'pointer',
              }}
            >
              Reset tracker
            </button>
          </div>
        </div>
      </div>

      <ProfileModal
        isOpen={!state.profileSetup || showProfile}
        profile={state.profile}
        onSave={handleProfileSave}
      />

      <ResumeBuilder
        isOpen={resumeOpen}
        onClose={() => setResumeOpen(false)}
        profile={state.profile}
        apiKey={state.profile.apiKey}
      />

      {profileContact && (
        <ProfessorCard
          contact={profileContact}
          onClose={() => setProfileContact(null)}
          onUpdate={patch => {
            handleContactUpdate(profileContact.id, patch)
            setProfileContact(prev => prev ? { ...prev, ...patch } : prev)
          }}
          profile={state.profile}
        />
      )}

      <AIDrawer
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        aiContext={aiContext}
        profile={state.profile}
        onSaveNote={(contactId, note) => {
          update(s => ({
            ...s,
            contacts: s.contacts.map(c =>
              c.id === contactId
                ? { ...c, notes: c.notes ? `${c.notes}\n\n${note}` : note }
                : c
            ),
          }))
          appendLog({ type: 'note_saved', day: state.viewDay })
        }}
      />
    </div>
  )
}
