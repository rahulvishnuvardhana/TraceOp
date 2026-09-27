import { describe, it, expect } from 'vitest'
import { isNortheasternEmail } from '../src/lib/authDomain'

describe('isNortheasternEmail', () => {
  it('accepts Northeastern addresses and subdomains', () => {
    expect(isNortheasternEmail('vishnuvardhana.r@northeastern.edu')).toBe(true)
    expect(isNortheasternEmail('Jane.Doe@NORTHEASTERN.EDU')).toBe(true)
    expect(isNortheasternEmail('a@ccs.northeastern.edu')).toBe(true)
    expect(isNortheasternEmail('a@husky.neu.edu')).toBe(true)
    expect(isNortheasternEmail('a@neu.edu')).toBe(true)
  })
  it('rejects non-Northeastern and malformed addresses', () => {
    expect(isNortheasternEmail('someone@gmail.com')).toBe(false)
    expect(isNortheasternEmail('someone@northeastern.edu.evil.com')).toBe(false)
    expect(isNortheasternEmail('northeastern.edu')).toBe(false)
    expect(isNortheasternEmail('')).toBe(false)
    expect(isNortheasternEmail('a@fakenortheastern.edu')).toBe(false)
  })
})
