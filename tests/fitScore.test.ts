import { describe, it, expect } from 'vitest'
import { computeFitScore } from '@/lib/fitScore'
import { makeContact, makeProfile } from './fixtures'

describe('computeFitScore', () => {
  it('returns "unknown" when the professor side has no text', () => {
    const r = computeFitScore(
      makeContact({ area: '', researchSummary: '', topicKeywords: '' }),
      makeProfile(),
    )
    expect(r.level).toBe('unknown')
    expect(r.score).toBe(0)
  })

  it('returns "unknown" when the student profile has no text', () => {
    const r = computeFitScore(
      makeContact(),
      makeProfile({ skills: '', researchInterests: '', coursework: '' }),
    )
    expect(r.level).toBe('unknown')
  })

  it('flags a strong fit when 3+ terms overlap', () => {
    const r = computeFitScore(
      makeContact({
        area: 'reinforcement learning robotics',
        researchSummary: 'deep learning with python',
        topicKeywords: 'pytorch',
      }),
      makeProfile({
        skills: 'reinforcement learning, robotics, python, pytorch',
        researchInterests: 'deep learning',
      }),
    )
    expect(r.level).toBe('strong')
    expect(r.score).toBeGreaterThanOrEqual(3)
  })

  it('expands single-word synonyms (security ↔ cybersecurity)', () => {
    const r = computeFitScore(
      makeContact({ area: 'cybersecurity for iot', researchSummary: '', topicKeywords: '' }),
      makeProfile({ skills: 'security', researchInterests: 'networks', coursework: '' }),
    )
    expect(r.matchedTerms.length).toBeGreaterThan(0)
  })

  it('returns "weak" when nothing overlaps', () => {
    const r = computeFitScore(
      makeContact({ area: 'quantum chemistry', researchSummary: '', topicKeywords: '' }),
      makeProfile({ skills: 'graphic design', researchInterests: 'typography', coursework: '' }),
    )
    expect(r.level).toBe('weak')
    expect(r.score).toBe(0)
  })
})
