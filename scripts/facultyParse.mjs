// Pure, side-effect-free helpers for the NEU faculty harvest. Kept separate from
// the network/scrape script so they can be unit-tested (tests/facultyParse.test.ts).

export const FACULTY_RE = /\b(professor|faculty|lecturer|chair)\b/i

export const DEPT_ABBR = {
  'Electrical and Computer Engineering': 'ECE',
  'Mechanical and Industrial Engineering': 'MIE',
  'Civil and Environmental Engineering': 'CEE',
  'Chemical Engineering': 'ChE',
  'Bioengineering': 'BioE',
  'Software Engineering and Information Systems': 'SES',
}

export function abbrevDept(d = '') {
  for (const [full, ab] of Object.entries(DEPT_ABBR)) if (d.includes(full)) return ab
  return d
}

export function decode(s = '') {
  return s
    .replace(/&#8217;|&#039;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#8211;/g, '–')
    .replace(/&quot;/g, '"')
    .replace(/<[^>]+>/g, '')
    .trim()
}

export function guessEmail(name) {
  const parts = (name || '').toLowerCase().replace(/[^a-z\s.-]/g, '').split(/\s+/).filter(Boolean)
  if (parts.length < 2) return ''
  const first = parts[0][0]
  const last = parts[parts.length - 1].replace(/[.-]/g, '')
  if (!first || !last) return ''
  return `${first}.${last}@northeastern.edu`
}

/** Law lists names as "Last, First" — flip to "First Last". Others pass through. */
export function flipName(s = '') {
  const d = decode(s)
  const m = d.match(/^([^,]+),\s*(.+)$/)
  return m ? `${m[2].trim()} ${m[1].trim()}` : d
}

/** First non-generic department name for a person's dept term IDs. */
export function firstDeptName(ids = [], deptMap = {}, exclude = []) {
  for (const id of ids) {
    if (exclude.includes(id)) continue
    const n = deptMap[id]
    if (n) return n
  }
  return ''
}

/** Whether any of a person's role/type term IDs is a faculty role. */
export function hasFacultyRole(ids = [], facultyIds) {
  return (ids || []).some(id => facultyIds.has(id))
}

export function emptyEntry(o) {
  return {
    name: '', dept: '', college: '', title: '', email: '', emailVerified: false, facultyPage: '',
    researchSummary: '', hiringStatus: 'unknown', hiringNote: '', papers: [], collaborators: '',
    citations: null, topics: '', grants: [], linkedinUrl: '', scholarUrl: '', githubUrl: '',
    labName: '', labWebsite: '', openAlexId: '', source: '', scrapedAt: new Date().toISOString(), ...o,
  }
}
