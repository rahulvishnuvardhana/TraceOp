// Classify a role's seniority level from its title, for the Jobs filter.
// Title-only (descriptions are too noisy); best-effort keyword matching.

export type JobLevel = 'Intern/Co-op' | 'Entry' | 'Mid' | 'Senior' | 'Lead/Staff' | 'Other'

export const JOB_LEVELS: JobLevel[] = ['Intern/Co-op', 'Entry', 'Mid', 'Senior', 'Lead/Staff']

export function classifyLevel(title: string): JobLevel {
  const t = ` ${(title || '').toLowerCase()} `
  if (/intern|internship|co-?op|\bcoop\b/.test(t)) return 'Intern/Co-op'
  if (/principal|\bstaff\b|architect|distinguished|\bfellow\b|director|head of|\bvp\b|vice president|\blead\b/.test(t)) return 'Lead/Staff'
  if (/senior|\bsr\.?\b|\bsnr\b/.test(t)) return 'Senior'
  if (/junior|\bjr\.?\b|entry|new ?grad|graduate|\bassociate\b|early career|apprentice|trainee|university grad/.test(t)) return 'Entry'
  return 'Mid'
}
