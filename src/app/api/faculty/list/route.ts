// Read the global faculty_directory (the one-time scraped master list). Returns
// FacultyDirectoryEntry[] from Supabase; if the DB isn't configured or is empty
// (before the scrape/migration), returns an empty list so the Faculty page falls
// back to its live OpenAlex research-area search.

import { queryFaculty, isFacultyDbConfigured } from '@/lib/facultyStore'

export const maxDuration = 20

export async function POST(request: Request) {
  let body: { college?: string; dept?: string; q?: string; limit?: number } = {}
  try { body = await request.json() } catch { /* empty body ok */ }

  if (!isFacultyDbConfigured()) return Response.json({ faculty: [], source: 'none' })
  try {
    const faculty = await queryFaculty({ college: body.college, dept: body.dept, q: body.q, limit: body.limit ?? 4000 })
    return Response.json({ faculty, source: 'db' })
  } catch {
    return Response.json({ faculty: [], source: 'none' })
  }
}
