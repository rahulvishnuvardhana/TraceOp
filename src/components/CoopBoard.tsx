'use client'

import { useState } from 'react'
import { useTrackerState } from '@/lib/storage'
import { useCoopState } from '@/lib/coopStorage'
import { computeFitScore, type FitLevel } from '@/lib/fitScore'
import type { Contact, CoopJob, CoopStatus, UserProfile } from '@/lib/types'
import CoopDrawer, { type CoopMode } from './CoopDrawer'
import { CoopBoardColumns, CoopCalendar } from './coop/CoopViews'
import { PageHero } from '@/components/ui'

const STATUSES: CoopStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']
const FIT_CFG: Record<FitLevel, { label: string; color: string; bg: string }> = {
  strong: { label: 'Strong fit', color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  moderate: { label: 'Moderate fit', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
  weak: { label: 'Weak fit', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
  unknown: { label: 'Fit —', color: 'var(--ink-muted)', bg: 'color-mix(in srgb, var(--ink-muted) 14%, transparent)' },
}
const mono = 'var(--font-ibm-plex-mono)'

function jobFit(job: CoopJob, profile: UserProfile) {
  const pseudo = { area: job.title, researchSummary: job.jobDescription, topicKeywords: job.requiredSkills } as unknown as Contact
  return computeFitScore(pseudo, profile)
}

const fallbackProfile: UserProfile = {
  name: '', apiKey: '', program: '', skills: '', researchInterests: '',
  coursework: '', githubUrl: '', resumeHighlights: '', extraContext: '', followUpThresholdDays: 7,
}

export default function CoopBoard() {
  const { state } = useTrackerState()
  const profile = state?.profile ?? fallbackProfile
  const { jobs, addJob, updateJob, deleteJob } = useCoopState()

  const [pasteText, setPasteText] = useState('')
  const [pasteUrl, setPasteUrl] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [extractErr, setExtractErr] = useState<string | null>(null)
  const [drawer, setDrawer] = useState<{ jobId: string; mode: CoopMode } | null>(null)
  const [view, setView] = useState<'list' | 'board' | 'calendar'>('list')

  const drawerJob = drawer ? (jobs ?? []).find(j => j.id === drawer.jobId) ?? null : null

  async function handleExtract() {
    if (!pasteText.trim() && !pasteUrl.trim()) return
    setExtracting(true); setExtractErr(null)
    try {
      const res = await fetch('/api/coop-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: pasteText.trim() || undefined, url: pasteUrl.trim() || undefined, apiKey: profile.apiKey }),
      })
      const json = await res.json()
      if (!res.ok) { setExtractErr(json.error || 'Extraction failed'); return }
      const e = json.extracted
      addJob({
        title: e.title, company: e.company, location: e.location, url: e.url,
        jobDescription: e.jobDescription, requiredSkills: e.requiredSkills,
        responsibilities: e.responsibilities, hiringManager: e.hiringManager,
      })
      setPasteText(''); setPasteUrl('')
    } catch (err) {
      setExtractErr((err as Error).message || 'Extraction failed')
    } finally {
      setExtracting(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '7px 10px', borderRadius: 7, background: 'var(--surface-alt)',
    border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 13,
  }
  const labelStyle: React.CSSProperties = { fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: mono, color: 'var(--ink-soft)', marginBottom: 3 }

  return (
    <div style={{ minHeight: '100vh', maxWidth: 1000, margin: '0 auto', padding: '28px 22px 80px' }}>
      {/* Header */}
      <PageHero
        title="Co-op"
        accent="Hunt"
        subtitle="Paste a job → get an honest fit assessment, gaps, a pitch, and a tailored resume."
      />

      {!profile.name && (
        <div style={{ marginBottom: 18, padding: '10px 14px', borderRadius: 8, background: 'var(--accent-soft)', color: 'var(--ink-soft)', fontSize: 12.5, fontFamily: mono }}>
          Tip: set up your profile on the <a href="/professors" style={{ color: 'var(--accent-bright)' }}>Tracker page</a> so assessments can compare the job to your skills.
        </div>
      )}

      {/* Smart paste */}
      <div style={{ padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--line)', marginBottom: 26 }}>
        <div style={labelStyle}>Add a job — paste the description (LinkedIn can’t be fetched; paste its text)</div>
        <textarea
          value={pasteText}
          onChange={e => setPasteText(e.target.value)}
          rows={4}
          placeholder="Paste the full job description here…"
          style={{ ...inputStyle, resize: 'vertical', marginTop: 4, marginBottom: 8, fontFamily: 'var(--font-inter)' }}
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={pasteUrl}
            onChange={e => setPasteUrl(e.target.value)}
            placeholder="…or a non-LinkedIn posting URL (optional)"
            style={{ ...inputStyle, flex: 1, minWidth: 220 }}
          />
          <button
            onClick={handleExtract}
            disabled={extracting || (!pasteText.trim() && !pasteUrl.trim())}
            style={{ padding: '8px 16px', borderRadius: 8, background: 'var(--accent)', color: '#04120B', fontFamily: 'var(--font-space-grotesk)', fontSize: 13, fontWeight: 500, border: 'none', cursor: extracting ? 'default' : 'pointer', opacity: extracting || (!pasteText.trim() && !pasteUrl.trim()) ? 0.5 : 1 }}
          >
            {extracting ? 'Reading…' : '＋ Extract job'}
          </button>
          <button
            onClick={() => addJob({})}
            style={{ padding: '8px 14px', borderRadius: 8, background: 'transparent', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12, border: '1px solid var(--line)', cursor: 'pointer' }}
          >
            Add blank
          </button>
        </div>
        {extractErr && <div style={{ marginTop: 8, color: 'var(--danger)', fontSize: 12.5, fontFamily: mono }}>{extractErr}</div>}
      </div>

      {/* View toggle */}
      {(jobs ?? []).length > 0 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
          {(['list', 'board', 'calendar'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              style={{ padding: '6px 14px', borderRadius: 8, fontFamily: mono, fontSize: 12, textTransform: 'capitalize', cursor: 'pointer', border: '1px solid ' + (view === v ? 'var(--accent)' : 'var(--line)'), background: view === v ? 'var(--accent-soft)' : 'transparent', color: view === v ? 'var(--accent-bright)' : 'var(--ink-soft)' }}
            >
              {v}
            </button>
          ))}
        </div>
      )}

      {/* Jobs */}
      {jobs && jobs.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ink-muted)', fontFamily: mono, fontSize: 13 }}>
          No jobs yet. Paste a description above to get your first assessment.
        </div>
      )}

      {view === 'board' && <CoopBoardColumns jobs={jobs ?? []} onOpen={id => setDrawer({ jobId: id, mode: 'coop' })} />}
      {view === 'calendar' && <CoopCalendar jobs={jobs ?? []} />}

      <div style={{ display: view === 'list' ? 'flex' : 'none', flexDirection: 'column', gap: 14 }}>
        {(jobs ?? []).map(job => {
          const fit = jobFit(job, profile)
          const cfg = FIT_CFG[fit.level]
          const done = { assess: !!job.assessment, pitch: !!job.pitch, resume: !!job.resumeAdvice }
          return (
            <div key={job.id} style={{ padding: 16, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--line)' }} className="card-lift">
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
                <span style={{ padding: '3px 10px', borderRadius: 999, background: cfg.bg, color: cfg.color, fontFamily: mono, fontSize: 11, fontWeight: 600 }}>
                  {cfg.label}{fit.level !== 'unknown' ? ` · ${fit.score}` : ''}
                </span>
                {fit.matchedTerms.slice(0, 5).map(t => (
                  <span key={t} style={{ padding: '2px 8px', borderRadius: 999, background: 'var(--accent-soft)', color: 'var(--accent)', fontFamily: mono, fontSize: 10 }}>{t}</span>
                ))}
                <div style={{ flex: 1 }} />
                <select
                  value={job.status}
                  onChange={e => updateJob(job.id, { status: e.target.value as CoopStatus })}
                  style={{ ...inputStyle, width: 'auto', padding: '5px 8px', fontFamily: mono, fontSize: 12 }}
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                <div>
                  <div style={labelStyle}>Title</div>
                  <input style={inputStyle} value={job.title} onChange={e => updateJob(job.id, { title: e.target.value })} placeholder="Role title" />
                </div>
                <div>
                  <div style={labelStyle}>Company</div>
                  <input style={inputStyle} value={job.company} onChange={e => updateJob(job.id, { company: e.target.value })} placeholder="Company" />
                </div>
                <div>
                  <div style={labelStyle}>Location</div>
                  <input style={inputStyle} value={job.location} onChange={e => updateJob(job.id, { location: e.target.value })} placeholder="Location" />
                </div>
                <div>
                  <div style={labelStyle}>Posting URL</div>
                  <input style={inputStyle} value={job.url} onChange={e => updateJob(job.id, { url: e.target.value })} placeholder="https://…" />
                </div>
              </div>

              <div style={{ marginBottom: 8 }}>
                <div style={labelStyle}>Required skills (from the JD)</div>
                <input style={inputStyle} value={job.requiredSkills} onChange={e => updateJob(job.id, { requiredSkills: e.target.value })} placeholder="Extracted skills…" />
              </div>

              <details style={{ marginBottom: 10 }}>
                <summary style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-soft)', cursor: 'pointer' }}>Job description</summary>
                <textarea
                  value={job.jobDescription}
                  onChange={e => updateJob(job.id, { jobDescription: e.target.value })}
                  rows={5}
                  placeholder="Paste or edit the job description here…"
                  style={{ ...inputStyle, marginTop: 6, resize: 'vertical' }}
                />
              </details>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <ActionBtn label={done.assess ? 'Assessment ✓' : 'Assess my fit'} primary onClick={() => setDrawer({ jobId: job.id, mode: 'coop' })} />
                <ActionBtn label={done.pitch ? 'Pitch ✓' : 'Pitch'} onClick={() => setDrawer({ jobId: job.id, mode: 'coop_pitch' })} />
                <ActionBtn label={done.resume ? 'Resume ✓' : 'Tailor resume'} onClick={() => setDrawer({ jobId: job.id, mode: 'coop_resume' })} />
                <div style={{ flex: 1 }} />
                <ActionBtn label="Delete" danger onClick={() => { if (confirm('Delete this job?')) deleteJob(job.id) }} />
              </div>
            </div>
          )
        })}
      </div>

      <CoopDrawer
        isOpen={!!drawerJob}
        job={drawerJob}
        profile={profile}
        initialMode={drawer?.mode ?? 'coop'}
        onClose={() => setDrawer(null)}
        onSave={patch => { if (drawer) updateJob(drawer.jobId, patch) }}
      />
    </div>
  )
}

function ActionBtn({ label, onClick, primary, danger }: { label: string; onClick: () => void; primary?: boolean; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '7px 14px', borderRadius: 8, fontFamily: mono, fontSize: 12, cursor: 'pointer',
        border: '1px solid ' + (primary ? 'var(--accent)' : 'var(--line)'),
        background: primary ? 'var(--accent-soft)' : 'transparent',
        color: danger ? 'var(--danger)' : primary ? 'var(--accent-bright)' : 'var(--ink-soft)',
      }}
    >
      {label}
    </button>
  )
}
