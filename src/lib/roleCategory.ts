// Derive a coarse role category from a job title (no external data — pure keyword
// taxonomy). Ordered most-specific first so "ML Engineer" resolves to ML/AI, not
// the generic Software bucket. Used for the Jobs feed chips/filters and the
// dashboard keyword chips.

export type RoleCategory =
  | 'ML/AI'
  | 'Data'
  | 'Research'
  | 'Infra/DevOps'
  | 'Security'
  | 'Software'
  | 'Product'
  | 'Design'
  | 'Hardware'
  | 'Other'

// Each rule: category + the lowercase substrings that trigger it. First match wins.
const RULES: { cat: RoleCategory; kw: string[] }[] = [
  { cat: 'ML/AI', kw: ['machine learning', 'ml engineer', 'ml eng', ' ai ', 'a.i.', 'artificial intelligence', 'deep learning', 'nlp', 'computer vision', 'llm', 'genai', 'generative ai', 'applied scientist', 'research scientist', 'ml ops', 'mlops', 'ml infra', 'recommendation', 'speech', 'perception'] },
  { cat: 'Data', kw: ['data scientist', 'data science', 'data engineer', 'data analyst', 'analytics', 'business intelligence', ' bi ', 'data platform', 'etl', 'data warehouse', 'quantitative', 'statistician'] },
  { cat: 'Research', kw: ['research', 'phd', 'scientist', 'postdoc', 'research assistant', 'research intern'] },
  { cat: 'Infra/DevOps', kw: ['devops', 'sre', 'site reliability', 'infrastructure', 'platform engineer', 'cloud engineer', 'kubernetes', 'reliability', 'observability', 'systems engineer'] },
  { cat: 'Security', kw: ['security', 'cybersecurity', 'appsec', 'infosec', 'penetration', 'threat', 'cryptography', 'privacy engineer'] },
  { cat: 'Hardware', kw: ['hardware', 'firmware', 'embedded', 'fpga', 'asic', 'electrical engineer', 'chip', 'silicon', 'robotics engineer'] },
  { cat: 'Design', kw: ['designer', 'ux', 'ui/ux', 'product design', 'graphic', 'user experience', 'user research'] },
  { cat: 'Product', kw: ['product manager', 'product management', 'program manager', 'technical program', 'tpm', ' pm ', 'product owner'] },
  { cat: 'Software', kw: ['software', 'engineer', 'developer', 'full stack', 'fullstack', 'frontend', 'front end', 'backend', 'back end', 'mobile', 'ios', 'android', 'web developer', 'sde', 'programmer'] },
]

export function roleCategory(title: string, extra = ''): RoleCategory {
  // pad with spaces so word-boundary-ish keywords like " ai " / " pm " match at edges
  const hay = ` ${(title + ' ' + extra).toLowerCase()} `
  for (const rule of RULES) {
    if (rule.kw.some(k => hay.includes(k))) return rule.cat
  }
  return 'Other'
}

export const ROLE_CATEGORIES: RoleCategory[] = [
  'ML/AI', 'Data', 'Research', 'Infra/DevOps', 'Security', 'Software', 'Product', 'Design', 'Hardware', 'Other',
]
