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

export default function Tracker() {
  const { state, update, reset, addContact, saveStatus } = useTrackerState()
  const [aiOpen, setAiOpen] = useState(false)
  const [aiContext, setAiContext] = useState<AIContext | null>(null)
  const [showProfile, setShowProfile] = useState(false)
  const [logOpen, setLogOpen] = useState(false)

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
          className="rounded-2xl flex justify-between items-center flex-wrap gap-4 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #04040F 0%, #0B0620 55%, #04040F 100%)',
            color: 'var(--ink)',
            padding: '22px 28px',
            border: '1px solid rgba(139,92,246,0.25)',
            boxShadow: '0 0 40px rgba(139,92,246,0.12), 0 8px 32px rgba(0,0,0,0.6)',
          }}
        >
          {/* Dot grid overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle, rgba(139,92,246,0.12) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          {/* Purple + gold radial glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at 75% 50%, rgba(139,92,246,0.18) 0%, rgba(245,158,11,0.06) 50%, transparent 75%)',
            }}
          />
          {/* Subtle top edge highlight */}
          <div
            className="absolute top-0 left-0 right-0 pointer-events-none"
            style={{ height: 1, background: 'linear-gradient(90deg, transparent 0%, rgba(139,92,246,0.6) 50%, transparent 100%)' }}
          />

          <div className="flex-1 min-w-0 relative">
            {/* Eyebrow */}
            <div
              className="flex items-center gap-2 mb-2"
              style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(167,139,250,0.6)' }}
            >
              <span style={{ color: 'var(--accent)' }}>𓂀</span>
              <span>TA / RA Search Intelligence · Northeastern COE</span>
            </div>

            {/* Logo */}
            <div className="flex items-end gap-2 leading-tight">
              <span
                className="font-bold"
                style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '30px', letterSpacing: '-0.03em', color: '#E2E8F0' }}
              >
                Vel
              </span>
              <span
                className="font-bold pb-0.5"
                style={{
                  fontFamily: 'var(--font-space-grotesk)',
                  fontSize: '30px',
                  letterSpacing: '-0.03em',
                  background: 'linear-gradient(135deg, #A78BFA 0%, #F59E0B 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Eye
              </span>
              {/* Vibranium dot */}
              <span
                className="mb-1.5 ml-0.5"
                style={{
                  display: 'inline-block',
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  boxShadow: '0 0 8px rgba(139,92,246,0.8)',
                  animation: 'dot-pulse 2.5s ease-in-out infinite',
                }}
              />
            </div>

            {/* Date + days left badges */}
            <div className="flex items-center gap-2 mt-2.5 flex-wrap">
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  background: 'rgba(139,92,246,0.1)',
                  border: '1px solid rgba(139,92,246,0.2)',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '11px',
                  color: 'rgba(167,139,250,0.8)',
                }}
              >
                {fmtDate(state.startDate, 0)} → {fmtDate(state.startDate, TOTAL_DAYS - 1)}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 font-medium"
                style={{
                  background: 'rgba(245,158,11,0.15)',
                  color: '#FCD34D',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '11px',
                  border: '1px solid rgba(245,158,11,0.3)',
                  boxShadow: '0 0 8px rgba(245,158,11,0.15)',
                }}
              >
                {daysLeft}d left
              </span>
            </div>
          </div>

          {/* Right side: day counter + buttons */}
          <div className="flex items-center gap-6 shrink-0 relative">
            {/* Day counter */}
            <div className="text-center">
              <div
                className="font-bold tabular-nums leading-none"
                style={{
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '44px',
                  letterSpacing: '-0.04em',
                  background: 'linear-gradient(180deg, #E2E8F0 40%, rgba(139,92,246,0.6) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {String(viewDay).padStart(2, '0')}
              </div>
              <div style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px', color: 'rgba(139,92,246,0.5)', letterSpacing: '0.1em', marginTop: 2 }}>
                OF {TOTAL_DAYS}
              </div>
            </div>

            {/* Vertical divider */}
            <div style={{ width: 1, height: 44, background: 'rgba(139,92,246,0.2)' }} />

            {/* Action buttons */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                style={{
                  padding: '6px 16px',
                  borderRadius: 8,
                  background: 'rgba(139,92,246,0.1)',
                  color: '#C4B5FD',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '11px',
                  border: '1px solid rgba(139,92,246,0.3)',
                  cursor: 'pointer',
                  transition: 'background 0.15s, box-shadow 0.15s',
                  letterSpacing: '0.05em',
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement
                  el.style.background = 'rgba(139,92,246,0.2)'
                  el.style.boxShadow = '0 0 12px rgba(139,92,246,0.3)'
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement
                  el.style.background = 'rgba(139,92,246,0.1)'
                  el.style.boxShadow = 'none'
                }}
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => openAI({ mode: 'resume' })}
                style={{
                  padding: '6px 16px',
                  borderRadius: 8,
                  background: 'rgba(245,158,11,0.15)',
                  color: '#FCD34D',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '11px',
                  border: '1px solid rgba(245,158,11,0.35)',
                  cursor: 'pointer',
                  transition: 'background 0.15s, box-shadow 0.15s',
                  letterSpacing: '0.05em',
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement
                  el.style.background = 'rgba(245,158,11,0.25)'
                  el.style.boxShadow = '0 0 12px rgba(245,158,11,0.25)'
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement
                  el.style.background = 'rgba(245,158,11,0.15)'
                  el.style.boxShadow = 'none'
                }}
              >
                Resume AI
              </button>
            </div>
          </div>
        </div>

        {/* === Pipeline stats + progress === */}
        <PipelineStats contacts={state.contacts} doneTasks={doneTasks} totalTasks={totalTasks} />

        {/* === Main grid === */}
        <div className="grid gap-4" style={{ gridTemplateColumns: '340px 1fr' }}>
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
          <ContactsTable
            contacts={state.contacts}
            onUpdate={handleContactUpdate}
            onDelete={handleContactDelete}
            onAdd={handleAddContact}
            onOpenAI={openAI}
            apiKey={state.profile.apiKey}
          />
        </div>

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

      <AIDrawer
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        aiContext={aiContext}
        profile={state.profile}
      />
    </div>
  )
}
