import { describe, it, expect } from 'vitest'
import { buildPrompt } from '@/lib/prompts'
import { makeContact, makeProfile } from './fixtures'

const profile = makeProfile()
const contact = makeContact()

describe('buildPrompt — outreach', () => {
  it('email mode references the professor area and forbids a subject line', () => {
    const { system, user } = buildPrompt({ mode: 'email', contact, profile })
    expect(system).toMatch(/outreach emails/i)
    expect(user).toContain('reinforcement learning')
    expect(user).toMatch(/no subject line/i)
  })

  it('email mode throws when no contact is supplied', () => {
    expect(() => buildPrompt({ mode: 'email', profile })).toThrow(/contact required/i)
  })

  it('pitch mode lists the recent paper and demands a concrete connection', () => {
    const { user } = buildPrompt({ mode: 'pitch', contact, profile })
    expect(user).toContain('Sim2Real Transfer')
    expect(user).toMatch(/Pitch Angle/i)
  })
})

describe('buildPrompt — follow-up (optimistic, decline-aware)', () => {
  it('with NO reply, writes a silent-thread nudge (not a reply)', () => {
    const { user } = buildPrompt({ mode: 'followup', contact, profile })
    expect(user).toMatch(/NO reply|silent thread/i)
    expect(user).not.toMatch(/professor REPLIED/i)
  })

  it('with a reply, embeds the reply text and handles a decline gracefully', () => {
    const { user } = buildPrompt({
      mode: 'followup',
      contact,
      profile,
      replyText: 'Thanks, but I have no funding this term.',
    })
    expect(user).toContain('no funding this term')
    expect(user).toMatch(/DECLINED|not right now/i)
    expect(user).toMatch(/keep|kept in mind|gracious|positive/i)
  })

  it('system prompt enforces a warm, non-pushy tone', () => {
    const { system } = buildPrompt({ mode: 'followup', contact, profile })
    expect(system).toMatch(/optimistic|warm|never sound pushy/i)
  })

  it('throws without a contact', () => {
    expect(() => buildPrompt({ mode: 'followup', profile })).toThrow(/contact required/i)
  })
})

describe('buildPrompt — grounded Q&A (ask)', () => {
  it('embeds the question and the professor data on file', () => {
    const { system, user } = buildPrompt({
      mode: 'ask',
      contact,
      profile,
      question: 'Are they likely hiring RAs?',
    })
    expect(user).toContain('Are they likely hiring RAs?')
    expect(user).toContain('Sim2Real Transfer') // paper on file
    expect(system).toMatch(/ground every claim|say so plainly/i)
  })

  it('uses a sensible default question when none is given', () => {
    const { user } = buildPrompt({ mode: 'ask', contact, profile })
    expect(user).toMatch(/What should I know about this professor/i)
  })
})

describe('buildPrompt — misc', () => {
  it('research mode returns a structured brief', () => {
    const { user } = buildPrompt({ mode: 'research', contact, profile })
    expect(user).toMatch(/Research Focus/i)
  })

  it('throws on an unknown mode', () => {
    // @ts-expect-error intentionally invalid mode
    expect(() => buildPrompt({ mode: 'nope', contact, profile })).toThrow(/Unknown mode/i)
  })
})
