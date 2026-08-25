import { describe, it, expect } from 'vitest'
import {
  computeKpis, pipelineFunnel, statusDistribution, fitDistribution, coopByStatus, activitySeries,
} from '@/lib/metrics'
import { makeContact, makeProfile } from './fixtures'
import type { CoopJob, LogEntry } from '@/lib/types'

function coop(over: Partial<CoopJob> = {}): CoopJob {
  return {
    id: 'c1', title: 'SWE Co-op', company: 'Acme', location: 'Boston', url: '', jobDescription: '',
    requiredSkills: '', responsibilities: '', hiringManager: '', assessment: '', pitch: '', resumeAdvice: '',
    status: 'Saved', createdAt: new Date().toISOString(), notes: '', ...over,
  }
}

describe('computeKpis', () => {
  it('counts outreach, responses, rate, interviews, offers, co-op apps', () => {
    const contacts = [
      makeContact({ status: 'Not contacted' }),
      makeContact({ status: 'Emailed' }),
      makeContact({ status: 'Responded' }),
      makeContact({ status: 'Interview' }),
      makeContact({ status: 'Offer' }),
    ]
    const k = computeKpis(contacts, [coop(), coop({ status: 'Applied' })])
    expect(k.professors).toBe(5)
    expect(k.outreachSent).toBe(4)
    expect(k.responded).toBe(3)
    expect(k.responseRate).toBe(75)
    expect(k.interviews).toBe(2)
    expect(k.offers).toBe(1)
    expect(k.coopApps).toBe(2)
  })

  it('response rate is 0 (not NaN) when no outreach has gone out', () => {
    expect(computeKpis([makeContact({ status: 'Not contacted' })], []).responseRate).toBe(0)
  })
})

describe('pipelineFunnel', () => {
  it('is cumulative — each stage ≤ the previous', () => {
    const contacts = [makeContact({ status: 'Emailed' }), makeContact({ status: 'Responded' }), makeContact({ status: 'Offer' })]
    const f = pipelineFunnel(contacts)
    const counts = f.map(s => s.count)
    for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeLessThanOrEqual(counts[i - 1])
    expect(f[0]).toEqual({ stage: 'Contacted', count: 3 })
    expect(f.find(s => s.stage === 'Offer')!.count).toBe(1)
  })
})

describe('statusDistribution', () => {
  it('omits empty statuses and keeps counts', () => {
    const contacts = [makeContact({ status: 'Emailed' }), makeContact({ status: 'Emailed' }), makeContact({ status: 'Offer' })]
    expect(statusDistribution(contacts)).toEqual([
      { status: 'Emailed', count: 2 },
      { status: 'Offer', count: 1 },
    ])
  })
})

describe('fitDistribution', () => {
  it('buckets professors by computed fit level', () => {
    const profile = makeProfile({ skills: 'python, robotics, reinforcement learning, pytorch', researchInterests: 'deep learning' })
    const strong = makeContact({ area: 'reinforcement learning robotics', researchSummary: 'deep learning python', topicKeywords: 'pytorch' })
    const weak = makeContact({ area: 'quantum chemistry', researchSummary: '', topicKeywords: '' })
    const d = fitDistribution([strong, weak], profile)
    expect(d.find(x => x.level === 'Strong')!.count).toBe(1)
    expect(d.find(x => x.level === 'Weak')!.count).toBe(1)
  })
})

describe('coopByStatus', () => {
  it('counts by status, omitting zero-count statuses', () => {
    const d = coopByStatus([coop({ status: 'Saved' }), coop({ status: 'Applied' }), coop({ status: 'Applied' })])
    expect(d).toEqual([{ status: 'Saved', count: 1 }, { status: 'Applied', count: 2 }])
  })
})

describe('activitySeries', () => {
  it('returns `days` buckets oldest→newest with per-day counts', () => {
    const now = new Date().toISOString()
    const logs: LogEntry[] = [{ ts: now, type: 'ai_generated' }, { ts: now, type: 'contact_added' }]
    const s = activitySeries(logs, 7)
    expect(s).toHaveLength(7)
    expect(s[s.length - 1].count).toBe(2)
  })
})
