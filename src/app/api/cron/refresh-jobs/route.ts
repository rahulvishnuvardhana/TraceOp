// 12-hr freshness job: re-pull the seed ATS boards, upsert into job_postings, and
// mark any previously-open posting from a polled source that has now disappeared as
// 'closed' (the "is this posting still open?" check). Deploy-ready:
//   - Vercel cron hits GET with `Authorization: Bearer $CRON_SECRET` (see vercel.json).
//   - Locally (NODE_ENV !== production) it runs without a secret so a "Refresh now"
//     button / curl works before you deploy.

import { fetchJobs, SEED_BOARDS } from '@/lib/jobsSources'
import { upsertJobs, markClosedIfMissing, isJobsDbConfigured } from '@/lib/jobsStore'

export const maxDuration = 60

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET
  // No secret configured → allow (local `next start` runs in prod mode; the endpoint
  // only refreshes public job data). Once CRON_SECRET is set (Vercel), it's enforced:
  // the platform cron sends `Authorization: Bearer $CRON_SECRET`.
  if (!secret) return true
  const auth = request.headers.get('authorization')
  return auth === `Bearer ${secret}` || request.headers.get('x-cron-secret') === secret
}

async function run(request: Request): Promise<Response> {
  if (!authorized(request)) return Response.json({ error: 'unauthorized' }, { status: 401 })
  if (!isJobsDbConfigured()) return Response.json({ error: 'jobs DB not configured' }, { status: 503 })

  const runAt = new Date().toISOString()
  const jobs = await fetchJobs(SEED_BOARDS)
  const { upserted, error: upErr } = await upsertJobs(jobs, runAt)
  // Only reconcile sources that actually returned data this run, so a transient
  // fetch failure never wrongly closes a board's whole posting set.
  const polled = [...new Set(jobs.map(j => j.source))]
  const { closed, error: closeErr } = await markClosedIfMissing(polled, runAt)

  return Response.json({
    ok: !upErr && !closeErr,
    fetched: jobs.length, upserted, closed, polled, runAt,
    error: upErr || closeErr || null,
  })
}

// Vercel cron uses GET; POST supports a manual/local trigger.
export async function GET(request: Request) { return run(request) }
export async function POST(request: Request) { return run(request) }
