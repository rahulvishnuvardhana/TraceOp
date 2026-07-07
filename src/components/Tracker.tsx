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
    <div className="min-h-screen py-6 px-4">
      <div className="max-w-5xl mx-auto flex flex-col gap-4">

        {/* === Header === */}
        <div
          className="rounded-2xl flex justify-between items-center flex-wrap gap-4 relative overflow-hidden"
          style={{
            background: 'var(--ink)',
            color: 'var(--bg)',
            padding: '20px 24px',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          {/* Background texture */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 70% 50%, rgba(192,91,32,0.12) 0%, transparent 60%)' }}
          />

          <div className="flex-1 min-w-0 relative">
            <div
              className="flex items-center gap-2 mb-1"
              style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px', letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.5 }}
            >
              <span>𓂀</span>
              <span>TA / RA Search Intelligence · Northeastern COE</span>
            </div>
            <div className="flex items-end gap-3 leading-tight">
              <span
                className="font-bold"
                style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: '28px', letterSpacing: '-0.03em' }}
              >
                Vel
              </span>
              <span
                className="font-bold pb-0.5"
                style={{
                  fontFamily: 'var(--font-space-grotesk)',
                  fontSize: '28px',
                  letterSpacing: '-0.03em',
                  background: 'linear-gradient(135deg, #FB923C 0%, #FCD34D 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Eye
              </span>
            </div>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span
                className="rounded-full px-2.5 py-0.5"
                style={{
                  background: 'rgba(237,237,228,0.1)',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '11px',
                  opacity: 0.75,
                }}
              >
                {fmtDate(state.startDate, 0)} → {fmtDate(state.startDate, TOTAL_DAYS - 1)}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 font-medium"
                style={{
                  background: 'rgba(192,91,32,0.4)',
                  color: '#FECBA1',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '11px',
                  border: '1px solid rgba(192,91,32,0.5)',
                }}
              >
                {daysLeft}d left
              </span>
            </div>
          </div>

          <div className="flex items-center gap-5 shrink-0 relative">
            {/* Day counter */}
            <div className="text-center">
              <div
                className="font-bold tabular-nums leading-none"
                style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '40px', letterSpacing: '-0.03em' }}
              >
                {String(viewDay).padStart(2, '0')}
              </div>
              <div style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '10px', opacity: 0.45, letterSpacing: '0.08em', marginTop: 2 }}>
                OF {TOTAL_DAYS}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  background: 'rgba(237,237,228,0.1)',
                  color: 'rgba(237,237,228,0.85)',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '11px',
                  border: '1px solid rgba(237,237,228,0.18)',
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                  letterSpacing: '0.04em',
                }}
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => openAI({ mode: 'resume' })}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  background: 'rgba(192,91,32,0.4)',
                  color: '#FECBA1',
                  fontFamily: 'var(--font-ibm-plex-mono)',
                  fontSize: '11px',
                  border: '1px solid rgba(192,91,32,0.55)',
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                  letterSpacing: '0.04em',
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
        <div className="flex flex-wrap justify-between items-center gap-3">
          {/* Save status */}
          <span className="text-xs" style={{ color: saveColor, fontFamily: 'var(--font-ibm-plex-mono)' }}>
            {saveLabel}
          </span>

          {/* Export + reset */}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={exportContactsCSV}
              className="text-xs px-3 py-1.5 rounded-lg border transition-colors"
              style={{
                fontFamily: 'var(--font-ibm-plex-mono)',
                borderColor: 'var(--line)',
                color: 'var(--ink-soft)',
                background: 'none',
                cursor: 'pointer',
              }}
            >
              Export CSV
            </button>
            <button
              onClick={exportStateJSON}
              className="text-xs px-3 py-1.5 rounded-lg border transition-colors"
              style={{
                fontFamily: 'var(--font-ibm-plex-mono)',
                borderColor: 'var(--line)',
                color: 'var(--ink-soft)',
                background: 'none',
                cursor: 'pointer',
              }}
            >
              Backup JSON
            </button>
            <button
              onClick={handleReset}
              className="text-xs px-3 py-1.5 rounded-lg border transition-colors"
              style={{
                fontFamily: 'var(--font-ibm-plex-mono)',
                borderColor: 'var(--line)',
                color: 'var(--danger)',
                background: 'none',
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
