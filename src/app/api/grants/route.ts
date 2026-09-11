import type { Grant } from '@/lib/types'

export const maxDuration = 20

// Both NSF Award Search and NIH RePORTER are free, official, no-key government APIs
// explicitly built for programmatic search by PI name — same sanctioned-data posture
// as the OpenAlex-based research-profile route.
const HEADERS = {
  'User-Agent': 'TraceOp/1.0 (mailto:contact@traceop.app)',
}

async function fetchJson<T>(url: string, init: RequestInit = {}, timeoutMs = 8000): Promise<T | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...init, headers: { ...HEADERS, ...(init.headers ?? {}) }, signal: ctrl.signal })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

interface NSFAward {
  id?: string
  title?: string
  fundsObligatedAmt?: string
  startDate?: string
  expDate?: string
  awardeeName?: string
  piFirstName?: string
  piLastName?: string
  agency?: string
  fundProgramName?: string
}

interface NIHResult {
  project_title?: string
  appl_id?: number
  core_project_num?: string
  award_amount?: number
  project_start_date?: string
  project_end_date?: string
  agency_ic_admin?: { name?: string; abbreviation?: string }
  principal_investigators?: Array<{ full_name?: string }>
  organization?: { org_name?: string }
}

function formatAmount(n: number | string | undefined): string | undefined {
  if (n === undefined || n === null || n === '') return undefined
  const num = typeof n === 'string' ? Number(n) : n
  if (!Number.isFinite(num) || num <= 0) return undefined
  return `$${num.toLocaleString()}`
}

// NSF dates come back as "MM/DD/YYYY"; normalize to ISO "YYYY-MM-DD" so both agencies'
// dates sort and compare consistently (a lexicographic sort on MM/DD/YYYY is wrong).
function normalizeNsfDate(d: string | undefined): string | undefined {
  if (!d) return undefined
  const m = d.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!m) return d
  const [, mm, dd, yyyy] = m
  return `${yyyy}-${mm}-${dd}`
}

function dedupeByTitle(grants: Grant[]): Grant[] {
  const seen = new Set<string>()
  const out: Grant[] = []
  for (const g of grants) {
    const key = g.title.trim().toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(g)
  }
  return out
}

async function fetchNSF(name: string, university: string): Promise<{ grants: Grant[]; matched: boolean }> {
  const url = `https://www.research.gov/awardapi-service/v1/awards.json?pdPIName=%22${encodeURIComponent(name)}%22&printFields=id,title,fundsObligatedAmt,startDate,expDate,awardeeName,piFirstName,piLastName,agency,fundProgramName&rpp=25`
  const data = await fetchJson<{ response?: { award?: NSFAward[] } }>(url)
  const awards = data?.response?.award ?? []
  const uniLower = university.toLowerCase()

  const grants: Grant[] = awards
    .filter(a => !uniLower || (a.awardeeName ?? '').toLowerCase().includes(uniLower.split(' ')[0]))
    .map(a => ({
      title: a.title ?? 'Untitled award',
      agency: 'NSF',
      amount: formatAmount(a.fundsObligatedAmt),
      startDate: normalizeNsfDate(a.startDate),
      endDate: normalizeNsfDate(a.expDate),
      url: a.id ? `https://www.nsf.gov/awardsearch/showAward?AWD_ID=${a.id}` : undefined,
      source: 'nsf.gov' as const,
    }))

  return { grants: dedupeByTitle(grants), matched: grants.length > 0 }
}

async function fetchNIH(name: string, university: string): Promise<{ grants: Grant[]; matched: boolean }> {
  const data = await fetchJson<{ results?: NIHResult[] }>(
    'https://api.reporter.nih.gov/v2/projects/search',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        criteria: { pi_names: [{ any_name: name }] },
        offset: 0,
        limit: 25,
        sort_field: 'project_start_date',
        sort_order: 'desc',
      }),
    }
  )
  const results = data?.results ?? []
  const uniLower = university.toLowerCase()

  const grants: Grant[] = results
    .filter(r => !uniLower || (r.organization?.org_name ?? '').toLowerCase().includes(uniLower.split(' ')[0]))
    .map(r => ({
      title: r.project_title ?? 'Untitled project',
      agency: r.agency_ic_admin?.abbreviation || r.agency_ic_admin?.name || 'NIH',
      amount: formatAmount(r.award_amount),
      startDate: r.project_start_date?.slice(0, 10),
      endDate: r.project_end_date?.slice(0, 10),
      url: r.appl_id ? `https://reporter.nih.gov/project-details/${r.appl_id}` : undefined,
      source: 'reporter.nih.gov' as const,
    }))

  return { grants: dedupeByTitle(grants), matched: grants.length > 0 }
}

export async function POST(request: Request) {
  let body: { name?: string; university?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid body' }, { status: 400 })
  }

  const name = body.name?.trim()
  if (!name) {
    return Response.json({ error: 'Professor name is required' }, { status: 400 })
  }
  const university = body.university?.trim() || 'Northeastern University'

  const [nsf, nih] = await Promise.all([fetchNSF(name, university), fetchNIH(name, university)])

  const grants = [...nsf.grants, ...nih.grants].sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? '')).slice(0, 10)

  if (!nsf.matched && !nih.matched) {
    return Response.json({ matched: false, error: `No NSF or NIH grants found for "${name}".` }, { status: 404 })
  }

  return Response.json({
    matched: true,
    grants,
    sources: {
      nsf: { count: nsf.grants.length, matched: nsf.matched },
      nih: { count: nih.grants.length, matched: nih.matched },
    },
  })
}
