// Parse work-authorization / eligibility signals from a job description. Honest
// keyword detection only: it surfaces what the JD actually says so an F-1 student
// can spot deal-breakers (no sponsorship, citizenship, clearance) at a glance and
// filter them out. Pure and side-effect free.

export type EligibilityTone = 'block' | 'warn' | 'good' | 'info'
export interface EligibilityBadge { label: string; tone: EligibilityTone }
export interface Eligibility {
  badges: EligibilityBadge[]
  authRisk: boolean // a likely blocker for an F-1 student needing future sponsorship
}

export function parseEligibility(text: string): Eligibility {
  const t = (text || '').toLowerCase()
  const badges: EligibilityBadge[] = []
  if (!t) return { badges, authRisk: false }

  const has = (...phrases: string[]) => phrases.some(p => t.includes(p))

  const sponsors = has(
    'will sponsor', 'visa sponsorship is available', 'sponsorship is available', 'sponsorship available',
    'we sponsor', 'provide sponsorship', 'offer sponsorship', 'visa sponsorship provided',
  )
  const noSponsor = has(
    'not able to sponsor', 'unable to sponsor', 'no sponsorship', 'does not offer sponsorship',
    'do not offer sponsorship', 'will not sponsor', 'without sponsorship', 'not provide sponsorship',
    'not provide visa', 'no visa sponsorship', 'sponsorship is not available', 'not eligible for sponsorship',
    'not offer visa sponsorship', 'cannot sponsor',
  )
  const citizen = has(
    'u.s. citizen', 'us citizen', 'must be a citizen', 'citizenship is required', 'citizenship required',
    'u.s. citizenship', 'permanent resident', 'green card',
  )
  const clearance = has(
    'security clearance', 'active clearance', 'ts/sci', 'top secret', 'secret clearance',
    'government clearance', 'ability to obtain a clearance', 'eligible for a clearance',
  )
  const cptOpt = has('cpt', ' opt ', 'f-1', 'f1 visa', 'curricular practical training', 'optional practical training')

  let authRisk = false
  if (clearance) { badges.push({ label: 'Clearance', tone: 'block' }); authRisk = true }
  if (citizen && !sponsors) { badges.push({ label: 'US citizen / PR', tone: 'block' }); authRisk = true }
  if (noSponsor && !sponsors) { badges.push({ label: 'No sponsorship', tone: 'warn' }); authRisk = true }
  if (sponsors) badges.push({ label: 'Sponsors visa', tone: 'good' })
  if (cptOpt && !authRisk) badges.push({ label: 'CPT/OPT ok', tone: 'info' })

  return { badges, authRisk }
}
