import { describe, it, expect } from 'vitest'
import { roleCategory } from '@/lib/roleCategory'
import { companyTier } from '@/lib/companyTier'
import { parseLocation } from '@/lib/jobLocation'
import { buildDashItems, triageQueue, groupLanes } from '@/lib/metrics'
import type { Contact, CoopJob } from '@/lib/types'

describe('roleCategory', () => {
  it('classifies ML/AI titles', () => {
    expect(roleCategory('Machine Learning Engineer')).toBe('ML/AI')
    expect(roleCategory('Applied Scientist, NLP')).toBe('ML/AI')
    expect(roleCategory('Senior AI Researcher')).toBe('ML/AI')
  })
  it('classifies data / software / infra / security', () => {
    expect(roleCategory('Data Scientist')).toBe('Data')
    expect(roleCategory('Data Engineer')).toBe('Data')
    expect(roleCategory('Full Stack Developer')).toBe('Software')
    expect(roleCategory('Site Reliability Engineer')).toBe('Infra/DevOps')
    expect(roleCategory('Security Engineer')).toBe('Security')
    expect(roleCategory('Product Manager')).toBe('Product')
  })
  it('prefers the most specific bucket (ML over generic Software)', () => {
    expect(roleCategory('Machine Learning Software Engineer')).toBe('ML/AI')
  })
  it('falls back to Other', () => {
    expect(roleCategory('Barista')).toBe('Other')
  })
})

describe('companyTier', () => {
  it('maps big tech / enterprise to Large', () => {
    expect(companyTier('Google')).toBe('Large')
    expect(companyTier('Meta Platforms, Inc.')).toBe('Large')
    expect(companyTier('OpenAI')).toBe('Large')
    expect(companyTier('Deloitte')).toBe('Large')
  })
  it('maps recognizable scale-ups to Mid', () => {
    expect(companyTier('Ramp')).toBe('Mid')
    expect(companyTier('Notion Labs')).toBe('Mid')
  })
  it('defaults unknown companies to Startup', () => {
    expect(companyTier('Some Tiny Co')).toBe('Startup')
    expect(companyTier('')).toBe('Startup')
  })
})

describe('parseLocation (default-USA feed)', () => {
  it('detects US locations', () => {
    expect(parseLocation('San Francisco, CA').isUS).toBe(true)
    expect(parseLocation('New York, NY').isUS).toBe(true)
    expect(parseLocation('United States').isUS).toBe(true)
    expect(parseLocation('Remote - US').isUS).toBe(true)
    expect(parseLocation('Boston').isUS).toBe(true)
  })
  it('detects non-US and marks not-US', () => {
    expect(parseLocation('London, UK').isUS).toBe(false)
    expect(parseLocation('Bengaluru, India').country).toBe('Other')
    expect(parseLocation('Toronto, Canada').isUS).toBe(false)
  })
  it('flags remote', () => {
    expect(parseLocation('Remote').remote).toBe(true)
    expect(parseLocation('Remote - US').remote).toBe(true)
    expect(parseLocation('San Francisco, CA').remote).toBe(false)
  })
})

// ── Dashboard model ──────────────────────────────────────────
function contact(p: Partial<Contact>): Contact {
  return {
    id: p.id ?? 'c', name: p.name ?? 'Prof', dept: '', area: 'ML', email: '', githubUrl: '',
    linkedinUrl: '', googleScholar: '', facultyPage: '', labName: '', labWebsite: '', researchSummary: '',
    recentPapers: [], isHiring: 'unknown', hiringNote: '', pitchAngle: '', collaborators: '', citationStats: '',
    topicKeywords: '', grants: [], status: p.status ?? 'Not contacted', emailedAt: p.emailedAt, notes: '',
  } as Contact
}
function job(p: Partial<CoopJob>): CoopJob {
  return {
    id: p.id ?? 'j', title: p.title ?? 'ML Engineer', company: p.company ?? 'Acme', location: '', url: '',
    jobDescription: p.jobDescription ?? '', requiredSkills: '', responsibilities: '', hiringManager: '',
    assessment: p.assessment ?? '', pitch: '', resumeAdvice: '', status: p.status ?? 'Saved',
    createdAt: p.createdAt ?? new Date().toISOString(), appliedAt: p.appliedAt, notes: '',
  }
}
const old = new Date(Date.now() - 20 * 864e5).toISOString()

describe('buildDashItems / triageQueue / groupLanes', () => {
  it('flags an emailed-but-silent professor as a follow-up action', () => {
    const items = buildDashItems([contact({ status: 'Emailed', emailedAt: old })], [], 7)
    expect(items[0].lane).toBe('action')
    expect(items[0].action).toBe('follow-up')
    expect(items[0].chips).toContain('Faculty')
  })
  it('flags a saved job with a JD but no assessment as an assess action', () => {
    const items = buildDashItems([], [job({ status: 'Saved', jobDescription: 'Build ML systems', assessment: '' })], 7)
    expect(items[0].action).toBe('assess')
    expect(items[0].lane).toBe('action')
  })
  it('flags an applied-but-quiet job as follow-up', () => {
    const items = buildDashItems([], [job({ status: 'Applied', appliedAt: old })], 7)
    expect(items[0].action).toBe('follow-up')
  })
  it('routes offer/declined/rejected to CLOSED', () => {
    const items = buildDashItems([contact({ status: 'Offer' })], [job({ status: 'Rejected' })], 7)
    expect(groupLanes(items).closed.length).toBe(2)
  })
  it('triage returns only action items, most urgent first', () => {
    const items = buildDashItems(
      [contact({ id: 'a', status: 'Emailed', emailedAt: old })],
      [job({ id: 'b', status: 'Saved', jobDescription: 'x', assessment: '' })],
      7,
    )
    const q = triageQueue(items)
    expect(q.every(i => i.lane === 'action')).toBe(true)
    expect(q[0].action).toBe('follow-up') // urgency 1000+ beats assess 400
  })
})
