import { describe, it, expect } from 'vitest'
import { buildProfessorChunks } from '@/lib/professorChunks'
import { makeContact } from './fixtures'

describe('buildProfessorChunks', () => {
  it('returns [] when the contact has no intel worth embedding', () => {
    const empty = makeContact({
      area: '',
      dept: '',
      labName: '',
      researchSummary: '',
      pitchAngle: '',
      topicKeywords: '',
      hiringNote: '',
      recentPapers: [],
      grants: [],
    })
    expect(buildProfessorChunks(empty)).toEqual([])
  })

  it('emits separate chunks for summary, papers, and grants', () => {
    const chunks = buildProfessorChunks(
      makeContact({
        name: 'Jane',
        researchSummary: 'RL for robots',
        recentPapers: [{ title: 'Paper One', year: '2025', url: '' }],
        grants: [{ title: 'Big Grant', agency: 'NSF', source: 'nsf.gov' }],
      }),
    )
    expect(chunks.some(c => c.includes('research summary: RL for robots'))).toBe(true)
    expect(chunks.some(c => c.includes('recent paper') && c.includes('Paper One'))).toBe(true)
    expect(chunks.some(c => c.includes('grant (NSF)') && c.includes('Big Grant'))).toBe(true)
  })

  it('labels chunks with the professor name', () => {
    const chunks = buildProfessorChunks(makeContact({ name: 'Prof X', researchSummary: 'topic' }))
    expect(chunks[0].startsWith('Prof X —')).toBe(true)
  })
})
