import { describe, it, expect } from 'vitest'
import { COPILOT_RULES, KNOWN_GAPS, toUserProfile, verifiedProfileText, VERIFIED_SKILLS } from '@/lib/verifiedProfile'

describe('verified profile — ground truth guarantees', () => {
  it('known-gaps include the critical do-not-claim items', () => {
    for (const g of ['Kubernetes', 'Java', 'C++', 'CI/CD', 'Spark/PySpark', 'CPR/AED or First Aid certification']) {
      expect(KNOWN_GAPS).toContain(g)
    }
  })

  it('verified skills include real ones (Docker, PyTorch) and never a gap skill (Kubernetes)', () => {
    const skills = Object.values(VERIFIED_SKILLS).flat().join(' ').toLowerCase()
    expect(skills).toContain('docker')
    expect(skills).toContain('pytorch')
    expect(skills).not.toContain('kubernetes')
  })

  it('COPILOT_RULES encodes the core constraints', () => {
    expect(COPILOT_RULES).toMatch(/NEVER FABRICATE/)
    expect(COPILOT_RULES).toMatch(/CPT|F-1/)
    expect(COPILOT_RULES).toMatch(/May 2028/)
    expect(COPILOT_RULES).toMatch(/em dash/i)
    expect(COPILOT_RULES).toMatch(/one page/i)
    expect(COPILOT_RULES).toContain('[N]')
  })

  it('toUserProfile uses the real identity and never seeds a gap skill', () => {
    const p = toUserProfile()
    expect(p.name).toBe('Rahul Vishnuvardhana')
    expect(p.githubUrl).toContain('rahulvishnuvaradhana32-ctrl')
    expect(p.skills.toLowerCase()).not.toContain('kubernetes')
  })

  it('verifiedProfileText includes real employer, school, and eligibility', () => {
    const t = verifiedProfileText()
    expect(t).toMatch(/Hexaware/)
    expect(t).toMatch(/Northeastern/)
    expect(t).toMatch(/F-1/)
  })
})
