'use client'

import { useEffect, useMemo, useState } from 'react'
import { useFollows } from '@/lib/follows'
import { useTrackerState } from '@/lib/storage'
import { useCoopState } from '@/lib/coopStorage'
import { computeFitScore, type FitLevel } from '@/lib/fitScore'
import { COMPANY_TIERS } from '@/lib/companyTier'
import { parseEligibility, type Eligibility, type EligibilityTone } from '@/lib/eligibility'
import { classifyLevel } from '@/lib/jobLevel'
import type { Contact, JobPosting, JobSource, UserProfile } from '@/lib/types'
import { Card, Button, SectionTitle, PageHero } from '@/components/ui'

const mono = 'var(--font-ibm-plex-mono)'
const FIT_CFG: Record<FitLevel, { label: string; color: string }> = {
  strong: { label: 'Strong', color: '#4ADE80' },
  moderate: { label: 'Moderate', color: '#FBBF24' },
  weak: { label: 'Weak', color: '#F87171' },
  unknown: { label: '—', color: 'var(--ink-muted)' },
}
const ELIG_TONE: Record<EligibilityTone, { fg: string; bg: string; bd: string }> = {
  block: { fg: 'var(--danger)', bg: 'color-mix(in srgb, var(--danger) 12%, transparent)', bd: 'color-mix(in srgb, var(--danger) 35%, transparent)' },
  warn: { fg: 'var(--gold)', bg: 'color-mix(in srgb, var(--gold) 12%, transparent)', bd: 'color-mix(in srgb, var(--gold) 35%, transparent)' },
  good: { fg: 'var(--accent-bright)', bg: 'var(--accent-soft)', bd: 'var(--line-strong)' },
  info: { fg: 'var(--ink-soft)', bg: 'var(--surface-alt)', bd: 'var(--line)' },
}
const fallbackProfile: UserProfile = {
  name: '', apiKey: '', program: '', skills: '', researchInterests: '',
  coursework: '', githubUrl: '', resumeHighlights: '', extraContext: '', followUpThresholdDays: 7,
}
type Freshness = 'any' | '1' | '3' | '7' | '14' | '30'
const FRESHNESS: { v: Freshness; label: string }[] = [
  { v: 'any', label: 'Any time' }, { v: '1', label: '24h' }, { v: '3', label: '3d' },
  { v: '7', label: '7d' }, { v: '14', label: '14d' }, { v: '30', label: '30d' },
]

function fitFor(job: JobPosting, profile: UserProfile) {
  const pseudo = { area: job.title, researchSummary: job.description, topicKeywords: job.remote ? 'remote' : '' } as unknown as Contact
  return computeFitScore(pseudo, profile)
}

function postedAgo(iso: string): string {
  if (!iso) return ''
  const t = new Date(iso).getTime()
  if (Number.isNaN(t)) return ''
  const h = Math.floor((Date.now() - t) / 3600000)
  if (h < 1) return 'just now'
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return d < 30 ? `${d}d ago` : new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const inputStyle: React.CSSProperties = {
  padding: '7px 10px', borderRadius: 8, background: 'var(--surface-alt)',
  border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 13,
}

const selectStyle: React.CSSProperties = {
  padding: '7px 12px', borderRadius: 999, background: 'var(--surface-alt)',
  border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12, cursor: 'pointer',
}

export default function JobFeed() {
  const { companies, add, remove } = useFollows()
  const { state } = useTrackerState()
  const { jobs: coopJobs, addJob } = useCoopState()
  const profile = state?.profile ?? fallbackProfile

  const [posts, setPosts] = useState<JobPosting[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedSource, setFeedSource] = useState<'db' | 'live' | null>(null)
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState<'US' | 'any'>('US')
  const [freshness, setFreshness] = useState<Freshness>('any')
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [cat, setCat] = useState<string>('')
  const [level, setLevel] = useState<string>('')
  const [tier, setTier] = useState<string>('')
  const [hideAuthRisk, setHideAuthRisk] = useState(false)
  const [sortBy, setSortBy] = useState<'posted' | 'added'>('posted')
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set())
  const [newSlug, setNewSlug] = useState('')
  const [newSource, setNewSource] = useState<JobSource>('greenhouse')

  useEffect(() => {
    if (!companies) return
    let cancelled = false
    setLoading(true); setError(null)
    fetch('/api/jobs/list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ companies, country }) })
      .then(r => r.json())
      .then(d => { if (!cancelled) { setPosts(Array.isArray(d.jobs) ? d.jobs : []); setFeedSource(d.source ?? null) } })
      .catch(() => { if (!cancelled) setError('Could not load jobs.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [companies, country])

  useEffect(() => {
    setSavedUrls(new Set((coopJobs ?? []).map(j => j.url).filter(Boolean)))
  }, [coopJobs])

  // Categories present in the current result set (with counts), for the Role dropdown.
  const catCounts = useMemo(() => {
    const m = new Map<string, number>()
    for (const j of posts) m.set(j.roleCategory, (m.get(j.roleCategory) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [posts])

  // Seniority level per role (title-derived), with counts for the Level dropdown.
  const levelById = useMemo(() => {
    const m = new Map<string, string>()
    for (const j of posts) m.set(j.id, classifyLevel(j.title))
    return m
  }, [posts])
  const levelCounts = useMemo(() => {
    const m = new Map<string, number>()
    for (const j of posts) { const l = levelById.get(j.id) ?? 'Other'; m.set(l, (m.get(l) ?? 0) + 1) }
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [posts, levelById])

  // Work-authorization signals parsed from each JD (honest keyword detection).
  const eligById = useMemo(() => {
    const m = new Map<string, Eligibility>()
    for (const j of posts) m.set(j.id, parseEligibility(j.description))
    return m
  }, [posts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const cutoff = freshness === 'any' ? 0 : Date.now() - Number(freshness) * 864e5
    const list = posts.filter(j => {
      if (q && !(`${j.title} ${j.company}`.toLowerCase().includes(q))) return false
      if (remoteOnly && !j.remote) return false
      if (cat && j.roleCategory !== cat) return false
      if (level && (levelById.get(j.id) ?? 'Other') !== level) return false
      if (tier && j.companyTier !== tier) return false
      if (cutoff && (!j.postedAt || new Date(j.postedAt).getTime() < cutoff)) return false
      if (hideAuthRisk && eligById.get(j.id)?.authRisk) return false
      return true
    })
    const key = sortBy === 'added'
      ? (j: JobPosting) => j.firstSeenAt || j.postedAt || ''
      : (j: JobPosting) => j.postedAt || ''
    return [...list].sort((a, b) => key(b).localeCompare(key(a)))
  }, [posts, query, freshness, remoteOnly, cat, level, tier, hideAuthRisk, sortBy, eligById, levelById])

  const freshToday = useMemo(() => posts.filter(j => j.postedAt && Date.now() - new Date(j.postedAt).getTime() < 864e5).length, [posts])
  const addedWeek = useMemo(() => posts.filter(j => j.firstSeenAt && Date.now() - new Date(j.firstSeenAt).getTime() < 7 * 864e5).length, [posts])

  function save(job: JobPosting) {
    addJob({
      title: job.title, company: job.company, location: job.location, url: job.url,
      jobDescription: job.description, requiredSkills: '', responsibilities: '', hiringManager: '', status: 'Saved',
    })
    setSavedUrls(prev => new Set(prev).add(job.url))
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '26px 24px 80px' }}>
      <PageHero
        title="Jobs"
        subtitle={<>Open roles from public ATS boards, categorized and fit-scored to you.{' '}
          {loading ? 'Loading…' : <span style={{ color: 'var(--accent-bright)' }}>{addedWeek} added this week · {freshToday} posted today · {filtered.length} shown</span>}
          {feedSource === 'live' && <span style={{ color: 'var(--ink-muted)' }}> · live</span>}</>}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search title or company…" style={{ ...inputStyle, flex: 1, minWidth: 200, borderRadius: 999, padding: '9px 16px' }} />
          <button onClick={() => setCountry(c => (c === 'US' ? 'any' : 'US'))} style={{ ...inputStyle, cursor: 'pointer', fontFamily: mono, fontSize: 12, borderRadius: 999, color: country === 'US' ? 'var(--accent-bright)' : 'var(--ink-soft)', borderColor: country === 'US' ? 'var(--accent)' : 'var(--line)' }}>
            {country === 'US' ? '🇺🇸 USA' : '🌐 Anywhere'}
          </button>
          <button onClick={() => setRemoteOnly(v => !v)} style={{ ...inputStyle, cursor: 'pointer', fontFamily: mono, fontSize: 12, borderRadius: 999, color: remoteOnly ? 'var(--accent-bright)' : 'var(--ink-soft)', borderColor: remoteOnly ? 'var(--accent)' : 'var(--line)' }}>
            {remoteOnly ? '✓ ' : ''}Remote
          </button>
        </div>
      </PageHero>

      {/* Filters: posted-within · company tier · role category */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
        <select value={freshness} onChange={e => setFreshness(e.target.value as Freshness)} style={selectStyle} aria-label="Filter by posted date">
          {FRESHNESS.map(f => <option key={f.v} value={f.v}>{f.v === 'any' ? 'Any time' : `Posted ≤ ${f.label}`}</option>)}
        </select>
        <select value={tier} onChange={e => setTier(e.target.value)} style={selectStyle} aria-label="Filter by company tier">
          <option value="">All tiers</option>
          {COMPANY_TIERS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={cat} onChange={e => setCat(e.target.value)} style={selectStyle} aria-label="Filter by role">
          <option value="">All roles</option>
          {catCounts.map(([c, n]) => <option key={c} value={c}>{c} ({n})</option>)}
        </select>
        <select value={level} onChange={e => setLevel(e.target.value)} style={selectStyle} aria-label="Filter by level">
          <option value="">All levels</option>
          {levelCounts.map(([l, n]) => <option key={l} value={l}>{l} ({n})</option>)}
        </select>
        <select value={sortBy} onChange={e => setSortBy(e.target.value as 'posted' | 'added')} style={selectStyle} aria-label="Sort roles">
          <option value="posted">Newest posted</option>
          <option value="added">Newly added</option>
        </select>
        <button onClick={() => setHideAuthRisk(v => !v)} style={{ ...selectStyle, cursor: 'pointer', color: hideAuthRisk ? 'var(--accent-bright)' : 'var(--ink-soft)', borderColor: hideAuthRisk ? 'var(--accent)' : 'var(--line)' }} title="Hide roles that require US citizenship or a clearance, or that state no visa sponsorship">
          {hideAuthRisk ? '✓ ' : ''}Sponsor-friendly
        </button>
      </div>

      {/* Tracked companies (ingestion sources) */}
      <Card style={{ marginBottom: 16, padding: 14 }}>
        <SectionTitle style={{ marginBottom: 4 }}>Tracked companies</SectionTitle>
        <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginBottom: 8 }}>Public ATS boards we pull openings from — add a company&apos;s board slug. No scraping.</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {(companies ?? []).map(c => (
            <span key={`${c.source}-${c.slug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 9px', borderRadius: 999, background: 'var(--accent-soft)', color: 'var(--accent-bright)', fontFamily: mono, fontSize: 11 }}>
              {c.label || c.slug} <span style={{ opacity: 0.6 }}>{c.source}</span>
              <button onClick={() => remove(c.slug, c.source)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 13, lineHeight: 1 }}>×</button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
          <select value={newSource} onChange={e => setNewSource(e.target.value as JobSource)} style={{ ...inputStyle, width: 'auto', fontFamily: mono, fontSize: 12 }}>
            <option value="greenhouse">greenhouse</option>
            <option value="lever">lever</option>
            <option value="ashby">ashby</option>
          </select>
          <input value={newSlug} onChange={e => setNewSlug(e.target.value)} placeholder="board slug (e.g. stripe)" style={{ ...inputStyle, flex: 1, minWidth: 160 }} />
          <Button variant="ghost" onClick={() => { if (newSlug.trim()) { add({ source: newSource, slug: newSlug.trim().toLowerCase(), label: newSlug.trim() }); setNewSlug('') } }}>+ Track</Button>
        </div>
      </Card>

      {error && <div style={{ color: 'var(--danger)', fontFamily: mono, fontSize: 13, marginBottom: 12 }}>{error}</div>}
      {!loading && filtered.length === 0 && <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-muted)', padding: '30px 0', textAlign: 'center' }}>No matching roles. Widen the filters or track more companies.</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filtered.map(job => {
          const fit = fitFor(job, profile)
          const cfg = FIT_CFG[fit.level]
          const saved = savedUrls.has(job.url)
          const closed = job.postingStatus === 'closed'
          return (
            <Card key={job.id} style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14, opacity: closed ? 0.55 : 1 }} className="card-lift">
              <div style={{ width: 52, textAlign: 'center', flexShrink: 0 }}>
                <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 700, color: cfg.color }}>{fit.level !== 'unknown' ? fit.score : '—'}</div>
                <div style={{ fontFamily: mono, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.06em', color: cfg.color }}>{cfg.label}</div>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{job.title}</span>
                  <span style={{ padding: '1px 8px', borderRadius: 999, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 10 }}>{job.roleCategory}</span>
                  <span style={{ padding: '1px 8px', borderRadius: 999, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 10 }}>{job.companyTier}</span>
                  {(eligById.get(job.id)?.badges ?? []).map(b => {
                    const tc = ELIG_TONE[b.tone]
                    return <span key={b.label} style={{ padding: '1px 8px', borderRadius: 999, background: tc.bg, border: `1px solid ${tc.bd}`, color: tc.fg, fontFamily: mono, fontSize: 10 }}>{b.label}</span>
                  })}
                </div>
                <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', marginTop: 3 }}>
                  {job.company}{job.location ? ` · ${job.location}` : ''}{job.remote ? ' · Remote' : ''} · <span style={{ color: closed ? 'var(--danger)' : 'var(--ink-muted)' }}>{closed ? 'closed' : postedAgo(job.postedAt)}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                <a href={job.url} target="_blank" rel="noreferrer" style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12, textDecoration: 'none' }}>Apply ↗</a>
                <button onClick={() => save(job)} disabled={saved} title="Saves to your Co-op board; run assessment / pitch / tailored resume there." style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid ' + (saved ? 'var(--line)' : 'var(--accent)'), background: saved ? 'transparent' : 'var(--accent)', color: saved ? 'var(--ink-muted)' : '#04120B', fontFamily: mono, fontSize: 12, cursor: saved ? 'default' : 'pointer' }}>
                  {saved ? '✓ In Co-op' : '+ Save to Co-op'}
                </button>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
