'use client'

import type { Contact, UserProfile } from '@/lib/types'
import { computeFitScore, type FitLevel } from '@/lib/fitScore'

const LEVEL_CFG: Record<FitLevel, { label: string; color: string; bg: string }> = {
  strong: { label: 'Strong fit', color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  moderate: { label: 'Moderate fit', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
  weak: { label: 'Weak fit', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
  unknown: { label: 'Add your profile to score fit', color: '#64748B', bg: 'rgba(100,116,139,0.12)' },
}

// The "clean, simple analysis each student should do" — a fit read + a concrete
// readiness checklist, all computed from data already on file (no AI call).
export default function FitReadiness({ contact, profile }: { contact: Contact; profile: UserProfile }) {
  const fit = computeFitScore(contact, profile)
  const cfg = LEVEL_CFG[fit.level]

  const checklist: { done: boolean; label: string }[] = [
    {
      done: !!(profile.skills?.trim() && profile.researchInterests?.trim()),
      label: 'Your skills + research interests are filled in (needed to score fit)',
    },
    {
      done: (contact.recentPapers?.length ?? 0) > 0,
      label: 'Recent papers pulled — read at least one before reaching out',
    },
    {
      done: !!contact.pitchAngle?.trim(),
      label: 'Pitch angle generated (your concrete hook for the email)',
    },
    {
      done: !!profile.resumeHighlights?.trim(),
      label: 'Resume highlights ready to tailor to this professor',
    },
    {
      done: contact.status !== 'Not contacted',
      label: 'Outreach started',
    },
  ]

  const mono = 'var(--font-ibm-plex-mono)'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span
          style={{
            padding: '4px 12px',
            borderRadius: 999,
            background: cfg.bg,
            color: cfg.color,
            fontSize: 12,
            fontFamily: mono,
            fontWeight: 600,
          }}
        >
          {cfg.label}
          {fit.level !== 'unknown' ? ` · ${fit.score} shared term${fit.score === 1 ? '' : 's'}` : ''}
        </span>
        {fit.matchedTerms.slice(0, 8).map(t => (
          <span
            key={t}
            style={{
              padding: '3px 9px',
              borderRadius: 999,
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              fontSize: 11,
              fontFamily: mono,
            }}
          >
            {t}
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {checklist.map((item, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              fontSize: 13,
              lineHeight: 1.4,
              color: item.done ? 'var(--ink)' : 'var(--ink-soft)',
            }}
          >
            <span style={{ color: item.done ? '#10B981' : 'var(--ink-muted)', fontFamily: mono }}>
              {item.done ? '✓' : '○'}
            </span>
            {item.label}
          </div>
        ))}
      </div>
    </div>
  )
}
