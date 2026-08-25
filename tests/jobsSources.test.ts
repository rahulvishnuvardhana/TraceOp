import { describe, it, expect } from 'vitest'
import { normalizeGreenhouse, normalizeLever, normalizeAshby, stripHtml, fetchJobs } from '@/lib/jobsSources'
import type { Company } from '@/lib/types'

describe('stripHtml', () => {
  it('strips tags and decodes basic entities', () => {
    expect(stripHtml('<p>Hello&nbsp;&amp; <b>world</b></p>')).toBe('Hello & world')
  })
})

describe('normalizeGreenhouse', () => {
  it('maps the Greenhouse shape and flags remote from location', () => {
    const c: Company = { source: 'greenhouse', slug: 'stripe', label: 'Stripe' }
    const jobs = normalizeGreenhouse({ jobs: [{ id: 1, title: 'SWE Intern', location: { name: 'Remote - US' }, absolute_url: 'https://x/1', updated_at: '2026-08-01T00:00:00Z', content: '<p>Build things</p>' }] }, c)
    expect(jobs[0]).toMatchObject({ id: 'gh-stripe-1', title: 'SWE Intern', company: 'Stripe', location: 'Remote - US', url: 'https://x/1', source: 'greenhouse', remote: true })
    expect(jobs[0].description).toBe('Build things')
  })
})

describe('normalizeLever', () => {
  it('maps the Lever shape and converts the ms timestamp', () => {
    const c: Company = { source: 'lever', slug: 'palantir' }
    const jobs = normalizeLever([{ id: 'abc', text: 'Data Eng', categories: { location: 'NYC' }, hostedUrl: 'https://x/abc', createdAt: 1700000000000, descriptionPlain: 'Do data' }], c)
    expect(jobs[0]).toMatchObject({ id: 'lv-palantir-abc', title: 'Data Eng', location: 'NYC', url: 'https://x/abc', source: 'lever' })
    expect(jobs[0].postedAt).toContain('2023')
  })
})

describe('normalizeAshby', () => {
  it('maps the Ashby shape and drops unlisted roles', () => {
    const c: Company = { source: 'ashby', slug: 'ramp' }
    const jobs = normalizeAshby({ jobs: [
      { id: '1', title: 'ML Eng', location: 'SF', jobUrl: 'https://x/1', publishedAt: '2026-01-01T00:00:00Z', descriptionPlain: 'ml', isRemote: false, isListed: true },
      { id: '2', title: 'Hidden', jobUrl: 'https://x/2', isListed: false },
    ] }, c)
    expect(jobs).toHaveLength(1)
    expect(jobs[0]).toMatchObject({ id: 'ash-ramp-1', title: 'ML Eng', location: 'SF', source: 'ashby' })
  })
})

describe('fetchJobs', () => {
  it('is exported as a function', () => {
    expect(typeof fetchJobs).toBe('function')
  })
})
