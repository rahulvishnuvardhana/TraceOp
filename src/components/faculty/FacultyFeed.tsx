'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTrackerState } from '@/lib/storage'
import { computeFitScore, type FitLevel } from '@/lib/fitScore'
import { campusesFor, CAMPUSES } from '@/lib/facultyCampus'
import type { Contact, FacultyMatch, FacultyDirectoryEntry, UserProfile } from '@/lib/types'
import { Card, Button, PageHero } from '@/components/ui'

const mono = 'var(--font-ibm-plex-mono)'
const FIT_CFG: Record<FitLevel, { label: string; color: string }> = {
  strong: { label: 'Strong', color: '#4ADE80' },
  moderate: { label: 'Moderate', color: '#FBBF24' },
  weak: { label: 'Weak', color: '#F87171' },
  unknown: { label: '—', color: 'var(--ink-muted)' },
}
const fallbackProfile: UserProfile = {
  name: '', apiKey: '', program: '', skills: '', researchInterests: '',
  coursework: '', githubUrl: '', resumeHighlights: '', extraContext: '', followUpThresholdDays: 7,
}

function fitForDir(f: FacultyDirectoryEntry, profile: UserProfile) {
  const pseudo = { area: `${f.title} ${f.dept}`, researchSummary: f.researchSummary, topicKeywords: f.topics } as unknown as Contact
  return computeFitScore(pseudo, profile)
}
function fitForMatch(f: FacultyMatch, profile: UserProfile, query: string) {
  const pseudo = { area: `${query} ${f.topics.join(' ')}`, researchSummary: f.sampleTitle, topicKeywords: f.topics.join(', ') } as unknown as Contact
  return computeFitScore(pseudo, profile)
}

const inputStyle: React.CSSProperties = {
  padding: '9px 12px', borderRadius: 999, background: 'var(--surface-alt)',
  border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 14,
}
const selectStyle: React.CSSProperties = {
  padding: '7px 12px', borderRadius: 999, background: 'var(--surface-alt)',
  border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12,
  cursor: 'pointer', maxWidth: 240,
}

export default function FacultyFeed() {
  const { state, update, addContact } = useTrackerState()
  const profile = state?.profile ?? fallbackProfile

  const [mode, setMode] = useState<'directory' | 'search'>('directory')
  const [q, setQ] = useState('')
  const [college, setCollege] = useState<string>('any')
  const [dept, setDept] = useState<string>('')
  const [campusFilter, setCampusFilter] = useState<string>('any')
  const [fitFilter, setFitFilter] = useState<string>('any')

  // Directory (DB)
  const [directory, setDirectory] = useState<FacultyDirectoryEntry[]>([])
  const [dirLoading, setDirLoading] = useState(false)
  const [dirEmpty, setDirEmpty] = useState(false)

  // Research search (OpenAlex, live)
  const [lastQuery, setLastQuery] = useState('')
  const [results, setResults] = useState<FacultyMatch[]>([])
  const [searching, setSearching] = useState(false)
  const [searchErr, setSearchErr] = useState<string | null>(null)

  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set())
  const existingNames = useMemo(() => new Set((state?.contacts ?? []).map(c => c.name.trim().toLowerCase()).filter(Boolean)), [state?.contacts])

  useEffect(() => {
    let cancelled = false
    setDirLoading(true)
    fetch('/api/faculty/list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
      .then(r => r.json())
      .then(d => { if (!cancelled) { const list = Array.isArray(d.faculty) ? d.faculty : []; setDirectory(list); setDirEmpty(list.length === 0) } })
      .catch(() => { if (!cancelled) setDirEmpty(true) })
      .finally(() => { if (!cancelled) setDirLoading(false) })
    return () => { cancelled = true }
  }, [])

  const colleges = useMemo(() => [...new Set(directory.map(f => f.college).filter(Boolean))].sort(), [directory])
  const depts = useMemo(
    () => [...new Set(directory.filter(f => college === 'any' || f.college === college).map(f => f.dept).filter(Boolean))].sort(),
    [directory, college],
  )

  // Fit computed once per faculty (used for the fit filter, the fit-first sort, and the card).
  const fitByPage = useMemo(() => {
    const m = new Map<string, ReturnType<typeof fitForDir>>()
    for (const f of directory) m.set(f.facultyPage, fitForDir(f, profile))
    return m
  }, [directory, profile])

  const filteredDir = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = directory.filter(f => {
      if (college !== 'any' && f.college !== college) return false
      if (dept && f.dept !== dept) return false
      if (campusFilter !== 'any' && !(campusesFor(f.name) as string[]).includes(campusFilter)) return false
      if (fitFilter !== 'any' && (fitByPage.get(f.facultyPage)?.level ?? 'unknown') !== fitFilter) return false
      if (s && !(`${f.name} ${f.dept} ${f.title} ${f.email}`.toLowerCase().includes(s))) return false
      return true
    })
    // Surface the strongest-fit professors first.
    return list.sort((a, b) => (fitByPage.get(b.facultyPage)?.score ?? 0) - (fitByPage.get(a.facultyPage)?.score ?? 0))
  }, [directory, q, college, dept, campusFilter, fitFilter, fitByPage])

  // Safety net: if the user typed a person's name while in "research area" mode,
  // find directory people that match so we can point them to the right place.
  const dirNameMatches = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return [] as FacultyDirectoryEntry[]
    return directory.filter(f => `${f.name} ${f.dept} ${f.title}`.toLowerCase().includes(s)).slice(0, 5)
  }, [directory, q])

  async function runSearch() {
    const query = q.trim()
    if (!query) return
    setSearching(true); setSearchErr(null); setLastQuery(query)
    try {
      const r = await fetch('/api/faculty/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) })
      const d = await r.json()
      if (!r.ok) { setSearchErr(d.error || 'Search failed'); setResults([]); return }
      setResults(Array.isArray(d.faculty) ? d.faculty : [])
    } catch (e) { setSearchErr((e as Error).message || 'Search failed') }
    finally { setSearching(false) }
  }

  function trackDir(f: FacultyDirectoryEntry) {
    const id = addContact()
    update(s => ({
      ...s,
      contacts: s.contacts.map(c => c.id === id ? {
        ...c, name: f.name, dept: f.dept, area: f.title, email: f.email, facultyPage: f.facultyPage,
        researchSummary: f.researchSummary, topicKeywords: f.topics, linkedinUrl: f.linkedinUrl,
        googleScholar: f.scholarUrl, githubUrl: f.githubUrl, labName: f.labName, labWebsite: f.labWebsite,
      } : c),
    }))
    setSavedKeys(prev => new Set(prev).add(f.facultyPage))
  }
  function trackMatch(f: FacultyMatch) {
    const id = addContact()
    update(s => ({
      ...s,
      contacts: s.contacts.map(c => c.id === id ? { ...c, name: f.name, area: lastQuery, researchSummary: f.sampleTitle, topicKeywords: f.topics.join(', ') } : c),
    }))
    setSavedKeys(prev => new Set(prev).add(f.openAlexId))
  }

  const isTracked = (name: string, key: string) => savedKeys.has(key) || existingNames.has(name.trim().toLowerCase())

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '26px 24px 80px' }}>
      <PageHero
        title="Faculty"
        subtitle={mode === 'directory'
          ? <>Browse the Northeastern faculty directory, fit-scored to you. {dirLoading ? 'Loading…' : dirEmpty ? <span style={{ color: 'var(--gold)' }}>directory unavailable</span> : <span style={{ color: 'var(--accent-bright)' }}>{filteredDir.length} shown</span>}</>
          : 'Discover NU faculty by research area from OpenAlex — open academic data. No scraping.'}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && mode === 'search') runSearch() }}
            placeholder={mode === 'directory' ? 'Search a professor by name (or department, title)…' : 'Research AREA, not a name — e.g. reinforcement learning, robotics'}
            style={{ ...inputStyle, flex: 1, minWidth: 220 }}
          />
          {mode === 'search' && <Button onClick={runSearch}>{searching ? 'Searching…' : 'Search'}</Button>}
        </div>
      </PageHero>

      {/* Mode + college filters */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
        {(['directory', 'search'] as const).map(m => (
          <button key={m} onClick={() => setMode(m)} style={{ padding: '6px 14px', borderRadius: 999, fontFamily: mono, fontSize: 12, textTransform: 'capitalize', cursor: 'pointer', border: '1px solid ' + (mode === m ? 'var(--accent)' : 'var(--line)'), background: mode === m ? 'var(--accent-soft)' : 'transparent', color: mode === m ? 'var(--accent-bright)' : 'var(--ink-soft)' }}>
            {m === 'directory' ? 'Directory (by name)' : 'By research area'}
          </button>
        ))}
        {mode === 'directory' && directory.length > 0 && (
          <>
            <span style={{ width: 1, height: 20, background: 'var(--line)' }} />
            <select value={college} onChange={e => { setCollege(e.target.value); setDept('') }} style={selectStyle} aria-label="Filter by college">
              <option value="any">All colleges</option>
              {colleges.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={dept} onChange={e => setDept(e.target.value)} style={selectStyle} aria-label="Filter by department">
              <option value="">All departments</option>
              {depts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={campusFilter} onChange={e => setCampusFilter(e.target.value)} style={selectStyle} aria-label="Filter by campus">
              <option value="any">All campuses</option>
              {CAMPUSES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={fitFilter} onChange={e => setFitFilter(e.target.value)} style={selectStyle} aria-label="Filter by fit">
              <option value="any">All fit</option>
              <option value="strong">Strong fit</option>
              <option value="moderate">Moderate fit</option>
              <option value="weak">Weak fit</option>
            </select>
          </>
        )}
      </div>

      {mode === 'directory' && !dirEmpty && !dirLoading && (
        <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginBottom: 12, lineHeight: 1.5 }}>
          <span style={{ color: 'var(--gold)', fontWeight: 700 }}>*</span> unverified email (a best-guess from the standard Northeastern format). Confirm it on the faculty page before sending.
        </div>
      )}

      {/* Directory mode */}
      {mode === 'directory' && (
        <>
          {dirEmpty && !dirLoading && (
            <Card style={{ marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                <div style={{ color: 'var(--ink)', fontWeight: 600, marginBottom: 2 }}>Directory unavailable right now</div>
                The Northeastern faculty directory couldn&apos;t load. You can still discover faculty live by research area via OpenAlex.
              </div>
              <Button onClick={() => setMode('search')}>Search live instead →</Button>
            </Card>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredDir.slice(0, 400).map(f => {
              const fit = fitByPage.get(f.facultyPage) ?? fitForDir(f, profile); const cfg = FIT_CFG[fit.level]
              const tracked = isTracked(f.name, f.facultyPage)
              return (
                <Card key={f.facultyPage} style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14 }} className="card-lift">
                  <div style={{ width: 52, textAlign: 'center', flexShrink: 0 }}>
                    <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 700, color: cfg.color }}>{fit.level !== 'unknown' ? fit.score : '—'}</div>
                    <div style={{ fontFamily: mono, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.06em', color: cfg.color }}>{cfg.label}</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{f.name}</span>
                      {f.dept && <span style={{ padding: '1px 8px', borderRadius: 999, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 10 }}>{f.dept}</span>}
                      <span style={{ padding: '1px 8px', borderRadius: 999, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 10 }}>{f.college}</span>
                      <span style={{ padding: '1px 8px', borderRadius: 999, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-muted)', fontFamily: mono, fontSize: 10 }}>{campusesFor(f.name).join(', ')}</span>
                    </div>
                    <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', marginTop: 3 }}>
                      {f.title}
                      {f.email && <> · {f.email}{!f.emailVerified && <span title="Unverified: this email is a convention guess. Cross-check on the faculty page before sending." style={{ color: 'var(--gold)', fontWeight: 700 }}> *</span>}</>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    <a href={f.facultyPage} target="_blank" rel="noreferrer" style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12, textDecoration: 'none' }}>Faculty Page ↗</a>
                    <button onClick={() => trackDir(f)} disabled={tracked} style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid ' + (tracked ? 'var(--line)' : 'var(--accent)'), background: tracked ? 'transparent' : 'var(--accent)', color: tracked ? 'var(--ink-muted)' : '#04120B', fontFamily: mono, fontSize: 12, cursor: tracked ? 'default' : 'pointer' }}>
                      {tracked ? '✓ Tracked' : '+ Track'}
                    </button>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {/* Research search mode (OpenAlex) */}
      {mode === 'search' && (
        <>
          {dirNameMatches.length > 0 && (
            <Card style={{ marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', borderColor: 'var(--line-strong)' }}>
              <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                <span style={{ color: 'var(--ink)', fontWeight: 600 }}>Looking for a person?</span> {dirNameMatches.length} in the directory match “{q.trim()}”: {dirNameMatches.map(f => f.name).join(', ')}. Research search finds people by topic, not by name.
              </div>
              <Button onClick={() => setMode('directory')}>View in Directory →</Button>
            </Card>
          )}
          {searchErr && <div style={{ color: 'var(--danger)', fontFamily: mono, fontSize: 13, marginBottom: 12 }}>{searchErr}</div>}
          {!searching && !searchErr && results.length === 0 && (
            <div style={{ fontFamily: mono, fontSize: 13, color: 'var(--ink-muted)', padding: '30px 0', textAlign: 'center' }}>Search a research area (like “robotics” or “NLP”) to surface NU faculty publishing in it. To find a professor by name, use the Directory tab.</div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {results.map(f => {
              const fit = fitForMatch(f, profile, lastQuery); const cfg = FIT_CFG[fit.level]
              const tracked = isTracked(f.name, f.openAlexId)
              return (
                <Card key={f.openAlexId} style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 14 }} className="card-lift">
                  <div style={{ width: 56, textAlign: 'center', flexShrink: 0 }}>
                    <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 700, color: cfg.color }}>{fit.level !== 'unknown' ? fit.score : '—'}</div>
                    <div style={{ fontFamily: mono, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.06em', color: cfg.color }}>{cfg.label}</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{f.name}</div>
                    <div style={{ fontFamily: mono, fontSize: 12, color: 'var(--ink-soft)', marginTop: 2 }}>
                      {f.worksCount} paper{f.worksCount === 1 ? '' : 's'} on “{lastQuery}” · {f.citations.toLocaleString()} citations
                    </div>
                    <div style={{ marginTop: 4, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {f.topics.slice(0, 4).map(t => <span key={t} style={{ padding: '1px 7px', borderRadius: 999, background: 'var(--accent-soft)', color: 'var(--accent)', fontFamily: mono, fontSize: 10 }}>{t}</span>)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    <a href={f.openAlexId} target="_blank" rel="noreferrer" style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--line)', color: 'var(--ink-soft)', fontFamily: mono, fontSize: 12, textDecoration: 'none' }}>OpenAlex ↗</a>
                    <button onClick={() => trackMatch(f)} disabled={tracked} style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid ' + (tracked ? 'var(--line)' : 'var(--accent)'), background: tracked ? 'transparent' : 'var(--accent)', color: tracked ? 'var(--ink-muted)' : '#04120B', fontFamily: mono, fontSize: 12, cursor: tracked ? 'default' : 'pointer' }}>
                      {tracked ? '✓ Tracked' : '+ Track'}
                    </button>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
