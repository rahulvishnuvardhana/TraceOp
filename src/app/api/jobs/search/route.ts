import { fetchJobs } from '@/lib/jobsSources'
import type { Company } from '@/lib/types'

export const maxDuration = 20

// Fan out to the followed companies' public ATS boards and return merged jobs.
export async function POST(request: Request) {
  let body: { companies?: Company[] }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const companies = Array.isArray(body.companies) ? body.companies.slice(0, 40) : []
  if (!companies.length) return Response.json({ jobs: [] })
  const jobs = await fetchJobs(companies)
  return Response.json({ jobs })
}
