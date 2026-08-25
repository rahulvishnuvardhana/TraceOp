import { describe, it, expect } from 'vitest'
import { needsFollowUp, daysSinceEmailed, findDuplicateContact, splitCsv } from '@/lib/utils'
import { makeContact, daysAgo } from './fixtures'

describe('needsFollowUp', () => {
  it('is true when Emailed and past the threshold', () => {
    expect(needsFollowUp(makeContact({ status: 'Emailed', emailedAt: daysAgo(8) }), 7)).toBe(true)
  })

  it('is false when Emailed but still within the threshold', () => {
    expect(needsFollowUp(makeContact({ status: 'Emailed', emailedAt: daysAgo(2) }), 7)).toBe(false)
  })

  it('is true for "Followed up" past the threshold', () => {
    expect(needsFollowUp(makeContact({ status: 'Followed up', emailedAt: daysAgo(10) }), 7)).toBe(true)
  })

  it('is false for non-outreach statuses even if old', () => {
    expect(needsFollowUp(makeContact({ status: 'Not contacted', emailedAt: daysAgo(30) }), 7)).toBe(false)
    expect(needsFollowUp(makeContact({ status: 'Responded', emailedAt: daysAgo(30) }), 7)).toBe(false)
  })

  it('is false when there is no emailedAt timestamp', () => {
    expect(needsFollowUp(makeContact({ status: 'Emailed', emailedAt: undefined }), 7)).toBe(false)
  })
})

describe('daysSinceEmailed', () => {
  it('returns null when never emailed', () => {
    expect(daysSinceEmailed(makeContact({ emailedAt: undefined }))).toBeNull()
  })

  it('counts whole days since the email went out', () => {
    expect(daysSinceEmailed(makeContact({ emailedAt: daysAgo(3) }))).toBe(3)
  })
})

describe('findDuplicateContact', () => {
  const existing = [
    makeContact({ id: 'a', name: 'Dr. Jane Smith', email: 'jane@neu.edu', facultyPage: 'https://neu.edu/jane' }),
  ]

  it('matches on a normalized name (ignoring the "Dr." title)', () => {
    const m = findDuplicateContact({ name: 'jane smith', email: '', facultyPage: '' }, existing)
    expect(m?.matchedOn).toContain('name')
  })

  it('matches on email case-insensitively', () => {
    const m = findDuplicateContact({ name: '', email: 'JANE@NEU.EDU', facultyPage: '' }, existing)
    expect(m?.matchedOn).toContain('email')
  })

  it('matches on a normalized faculty page URL', () => {
    const m = findDuplicateContact({ name: '', email: '', facultyPage: 'http://www.neu.edu/jane/' }, existing)
    expect(m?.matchedOn).toContain('facultyPage')
  })

  it('returns null when nothing matches', () => {
    expect(findDuplicateContact({ name: 'Bob', email: 'bob@x.com', facultyPage: '' }, existing)).toBeNull()
  })

  it('excludes the contact currently being edited', () => {
    expect(findDuplicateContact({ name: 'jane smith', email: '', facultyPage: '' }, existing, 'a')).toBeNull()
  })
})

describe('splitCsv', () => {
  it('splits, trims, and drops empty entries', () => {
    expect(splitCsv('a, b ,,c ')).toEqual(['a', 'b', 'c'])
  })
})
