import type { Contact } from './types'
import { splitCsv } from './utils'

export interface OverlapMatch {
  contact: Contact
  sharedCollaborator: string
}

function normalize(n: string): string {
  return n.toLowerCase().trim().replace(/[.,]/g, '')
}

// Looser than exact string match: OpenAlex returns "First Last" full names, while
// user-typed contact names may include middle initials, "Prof.", suffixes, etc.
// Last-name + first-initial match trades some precision for recall — same posture
// already accepted for OpenAlex's own author disambiguation.
function namesMatch(a: string, b: string): boolean {
  const na = normalize(a).split(/\s+/).filter(Boolean)
  const nb = normalize(b).split(/\s+/).filter(Boolean)
  if (!na.length || !nb.length) return false
  const lastA = na[na.length - 1]
  const lastB = nb[nb.length - 1]
  if (lastA !== lastB) return false
  return na[0]?.[0] === nb[0]?.[0]
}

export function findOverlaps(current: Contact, allContacts: Contact[]): OverlapMatch[] {
  const collaborators = splitCsv(current.collaborators)
  if (!collaborators.length) return []

  const matches: OverlapMatch[] = []
  for (const other of allContacts) {
    if (other.id === current.id || !other.name.trim()) continue
    const hit = collaborators.find(collab => namesMatch(collab, other.name))
    if (hit) matches.push({ contact: other, sharedCollaborator: hit })
  }
  return matches
}
