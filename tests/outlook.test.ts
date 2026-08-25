import { describe, it, expect } from 'vitest'
import { defaultSubject, outlookWebComposeUrl, mailtoUrl } from '@/lib/outlook'

describe('defaultSubject', () => {
  it('includes the research area and student name', () => {
    expect(defaultSubject('reinforcement learning', 'Rahul')).toBe(
      'Prospective RA — reinforcement learning — Rahul',
    )
  })

  it('falls back to RA/TA when area is missing', () => {
    expect(defaultSubject('', 'Rahul')).toBe('Prospective RA/TA — Rahul')
    expect(defaultSubject(undefined, 'Rahul')).toBe('Prospective RA/TA — Rahul')
  })

  it('uses a placeholder when the student name is missing', () => {
    expect(defaultSubject('robotics', '')).toBe('Prospective RA — robotics — Prospective student')
  })
})

describe('outlookWebComposeUrl', () => {
  it('targets the Outlook web compose deep link with all params', () => {
    const url = outlookWebComposeUrl('a@b.edu', 'Hello World', 'line one two')
    expect(url.startsWith('https://outlook.office.com/mail/deeplink/compose?')).toBe(true)
    expect(url).toContain('to=a%40b.edu')
    expect(url).toContain('subject=Hello%20World')
    expect(url).toContain('body=line%20one%20two')
  })

  it('encodes spaces as %20, never "+" (mail-client-safe)', () => {
    const url = outlookWebComposeUrl('a@b.edu', 'a b c', 'd e f')
    expect(url).not.toContain('+')
    expect(url).toContain('%20')
  })

  it('encodes non-ASCII characters like the em dash', () => {
    const url = outlookWebComposeUrl('a@b.edu', 'RA — x', 'y')
    expect(url).toContain('%E2%80%94')
  })
})

describe('mailtoUrl', () => {
  it('produces a mailto: URL with encoded subject and body', () => {
    const url = mailtoUrl('a@b.edu', 'Re: hi', 'body text')
    expect(url.startsWith('mailto:a@b.edu?')).toBe(true)
    expect(url).toContain('subject=Re%3A%20hi')
    expect(url).toContain('body=body%20text')
  })
})
