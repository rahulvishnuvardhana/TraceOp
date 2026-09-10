'use client'

import { useState, useEffect } from 'react'
import { useTrackerState } from '@/lib/storage'
import { appendLog } from '@/lib/log'
import type { Contact, AIContext, UserProfile } from '@/lib/types'
import ContactsTable from './ContactsTable'
import AIDrawer from './AIDrawer'
import ProfileModal from './ProfileModal'
import LogViewer from './LogViewer'
import PipelineStats from './PipelineStats'
import ResumeBuilder from './ResumeBuilder'
import ProfessorCard from './ProfessorCard'
import { PageHero, Button } from '@/components/ui'

export default function Tracker() {
  const { state, update, reset, addContact, saveStatus } = useTrackerState()
  const [aiOpen, setAiOpen] = useState(false)
  const [aiContext, setAiContext] = useState<AIContext | null>(null)
  const [showProfile, setShowProfile] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [resumeOpen, setResumeOpen] = useState(false)
  const [resumeContact, setResumeContact] = useState<Contact | null>(null)
  const [profileContact, setProfileContact] = useState<Contact | null>(null)
  const [jumpToId, setJumpToId] = useState<string | null>(null)

  // Log session start once per mount
  useEffect(() => {
    appendLog({ type: 'session_start' })
  }, [])

  if (!state) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ color: 'var(--ink-soft)' }}>
        <span style={{ fontFamily: 'var(--font-ibm-plex-mono)', fontSize: '14px' }}>Loading…</span>
      </div>
    )
  }

  function openAI(ctx: AIContext) {
    setAiContext(ctx)
    setAiOpen(true)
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

  function handleContactMerged(name: string) {
    appendLog({ type: 'contact_merged', contact: name })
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
        <PageHero
          title="Outreach"
          accent="Tracker"
          subtitle="Your RA/TA position-hunt copilot."
          right={(
            <div style={{ display: 'flex', gap: 8 }}>
              <Button variant="ghost" onClick={() => setShowProfile(true)}>Profile</Button>
              <Button variant="ghost" onClick={() => setResumeOpen(true)}>Resume AI</Button>
            </div>
          )}
        />

        {/* === Pipeline stats === */}
        <PipelineStats
          contacts={state.contacts}
          followUpThreshold={state.profile.followUpThresholdDays ?? 7}
          onJumpToContact={c => setJumpToId(c.id)}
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
          profile={state.profile}
          followUpThreshold={state.profile.followUpThresholdDays ?? 7}
          onContactMerged={handleContactMerged}
          jumpToId={jumpToId}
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
                  el.style.borderColor = 'rgba(47,224,138,0.4)'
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
        onClose={() => { setResumeOpen(false); setResumeContact(null) }}
        profile={state.profile}
        apiKey={state.profile.apiKey}
        contact={resumeContact ?? undefined}
        onClearContact={() => setResumeContact(null)}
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
          allContacts={state.contacts}
          onTailorResume={c => { setResumeContact(c); setResumeOpen(true) }}
        />
      )}

      <AIDrawer
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        aiContext={aiContext}
        profile={state.profile}
        onOpenProfile={() => { setAiOpen(false); setShowProfile(true) }}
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
        onEmailSent={contactId => {
          const existing = state.contacts.find(c => c.id === contactId)
          handleContactUpdate(contactId, {
            status: 'Emailed',
            emailedAt: existing?.emailedAt ?? new Date().toISOString(),
          })
        }}
      />
    </div>
  )
}
