import { describe, it, expect } from 'vitest'
import { campusesFor, CAMPUSES } from '../src/lib/facultyCampus'

describe('CAMPUSES', () => {
  it('lists Boston plus the satellite campuses', () => {
    expect(CAMPUSES[0]).toBe('Boston')
    expect(CAMPUSES).toContain('Seattle')
    expect(CAMPUSES).toContain('Silicon Valley')
    expect(CAMPUSES).toContain('London')
  })
})

describe('campusesFor', () => {
  it('defaults unknown faculty to Boston (COE, other colleges, etc.)', () => {
    expect(campusesFor('Some Unlisted Professor')).toEqual(['Boston'])
    expect(campusesFor('')).toEqual(['Boston'])
  })

  it('resolves a known satellite faculty to that campus', () => {
    expect(campusesFor('Ian Gorton')).toContain('Seattle')
    expect(campusesFor('Usama Fayyad')).toContain('Portland')
  })

  it('is case- and punctuation-insensitive (normalized name key)', () => {
    expect(campusesFor('ian gorton')).toContain('Seattle')
    // parenthetical nickname is stripped before matching
    expect(campusesFor('Elizabeth Hawthorne')).toContain('Arlington')
    expect(campusesFor('Elizabeth (Beth) Hawthorne')).toContain('Arlington')
  })

  it('supports multi-campus faculty, including Boston+satellite duals', () => {
    const celestine = campusesFor('Thea Celestine')
    expect(celestine).toEqual(expect.arrayContaining(['Boston', 'Oakland', 'Arlington', 'Miami']))
    const padilla = campusesFor('Lace Padilla')
    expect(padilla).toEqual(expect.arrayContaining(['Boston', 'Oakland']))
  })

  it('regression: satellite faculty beyond directory page 1 now resolve (the backfill bug)', () => {
    // These names were NOT on page 1 of their campus filter, so they used to
    // fall through to the Boston default. After the all-pages harvest they resolve.
    expect(campusesFor('Steve Shafer')).toContain('Seattle')       // Seattle p2+
    expect(campusesFor('Zhifeng Sun')).toContain('Seattle')        // Seattle p2+
    expect(campusesFor('Karl Ni')).toContain('Silicon Valley')     // SV p2+
    expect(campusesFor('Raimond Winslow')).toContain('Portland')   // Portland p2+
    expect(campusesFor('Maryam Tanha')).toContain('Vancouver')     // Vancouver p2+
  })
})
