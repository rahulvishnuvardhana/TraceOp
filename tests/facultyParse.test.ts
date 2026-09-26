import { describe, it, expect } from 'vitest'
import {
  decode, guessEmail, flipName, firstDeptName, hasFacultyRole, abbrevDept, emptyEntry, FACULTY_RE,
} from '../scripts/facultyParse.mjs'

describe('decode', () => {
  it('unescapes HTML entities and strips tags', () => {
    expect(decode('Erin O&#8217;Connor')).toBe("Erin O'Connor")
    expect(decode('A &amp; B')).toBe('A & B')
    expect(decode('<b>Jane</b> Smith')).toBe('Jane Smith')
    expect(decode('  spaced  ')).toBe('spaced')
  })
})

describe('guessEmail', () => {
  it('builds first-initial.last@northeastern.edu', () => {
    expect(guessEmail('Jane Smith')).toBe('j.smith@northeastern.edu')
    expect(guessEmail('Aaron Van Der Berg')).toBe('a.berg@northeastern.edu')
  })
  it('returns empty for single-token or empty names', () => {
    expect(guessEmail('Madonna')).toBe('')
    expect(guessEmail('')).toBe('')
  })
})

describe('flipName', () => {
  it('flips "Last, First" to "First Last"', () => {
    expect(flipName('Austen, Maggie')).toBe('Maggie Austen')
  })
  it('passes names without a comma through unchanged', () => {
    expect(flipName('Jane Smith')).toBe('Jane Smith')
  })
})

describe('firstDeptName', () => {
  const map: Record<number, string> = { 3: 'Biology', 9: 'Mathematics', 2: 'College of Science' }
  it('returns the first mapped, non-excluded dept name', () => {
    expect(firstDeptName([2, 9, 3], map, [2])).toBe('Mathematics')
  })
  it('returns empty when nothing matches', () => {
    expect(firstDeptName([99], map)).toBe('')
    expect(firstDeptName([], map)).toBe('')
  })
})

describe('hasFacultyRole', () => {
  const FAC = new Set([1846, 1848])
  it('detects a faculty role id among a person’s roles', () => {
    expect(hasFacultyRole([2022, 1846], FAC)).toBe(true)
    expect(hasFacultyRole([2022, 1853], FAC)).toBe(false)
    expect(hasFacultyRole([], FAC)).toBe(false)
  })
})

describe('FACULTY_RE + abbrevDept', () => {
  it('matches real faculty titles, rejects staff', () => {
    expect(FACULTY_RE.test('Associate Clinical Professor')).toBe(true)
    expect(FACULTY_RE.test('Part-Time Lecturer')).toBe(true)
    expect(FACULTY_RE.test('Department Chair')).toBe(true)
    expect(FACULTY_RE.test('Academic Advisor')).toBe(false)
    expect(FACULTY_RE.test('Co-op Coordinator')).toBe(false)
  })
  it('abbreviates known departments, passes others through', () => {
    expect(abbrevDept('Electrical and Computer Engineering')).toBe('ECE')
    expect(abbrevDept('Physics')).toBe('Physics')
  })
})

describe('emptyEntry', () => {
  it('provides safe defaults and applies overrides', () => {
    const e = emptyEntry({ name: 'Jane', college: 'COS' })
    expect(e.name).toBe('Jane')
    expect(e.college).toBe('COS')
    expect(e.emailVerified).toBe(false)
    expect(Array.isArray(e.papers)).toBe(true)
    expect(typeof e.scrapedAt).toBe('string')
  })
})
