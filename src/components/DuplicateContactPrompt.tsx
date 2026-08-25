'use client'

import type { Contact, DuplicateMatch } from '@/lib/types'

interface Props {
  match: DuplicateMatch
  patch: Partial<Contact>
  onMerge: () => void
  onCreateSeparate: () => void
  onCancel: () => void
}

const FIELD_LABEL: Record<string, string> = {
  name: 'name',
  email: 'email',
  facultyPage: 'faculty page',
}

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={{ fontSize: '10px', color: 'var(--ink-muted)', fontFamily: 'var(--font-ibm-plex-mono)' }}>{label}</div>
      <div style={{ fontSize: '13px', color: 'var(--ink)' }}>{value || <span style={{ opacity: 0.4, fontStyle: 'italic' }}>—</span>}</div>
    </div>
  )
}

export default function DuplicateContactPrompt({ match, patch, onMerge, onCreateSeparate, onCancel }: Props) {
  const existing = match.contact

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 70, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(4,4,15,0.82)', backdropFilter: 'blur(8px)', padding: 16,
      }}
      onClick={e => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div
        style={{
          width: '100%', maxWidth: 560, borderRadius: 16, border: '1px solid rgba(47,224,138,0.3)',
          background: '#0A0918', boxShadow: '0 0 60px rgba(47,224,138,0.18), 0 24px 64px rgba(0,0,0,0.7)',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '18px 22px', borderBottom: '1px solid rgba(47,224,138,0.2)' }}>
          <div style={{ fontFamily: 'var(--font-space-grotesk)', fontSize: 16, fontWeight: 700, color: 'var(--ink)' }}>
            This looks like an existing contact
          </div>
          <div style={{ fontSize: 11, color: 'var(--ink-soft)', marginTop: 4, fontFamily: 'var(--font-ibm-plex-mono)' }}>
            Matched on: {match.matchedOn.map(f => FIELD_LABEL[f] ?? f).join(', ')}
          </div>
        </div>

        <div style={{ padding: '18px 22px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--accent)', marginBottom: 8, fontFamily: 'var(--font-ibm-plex-mono)' }}>
              Existing contact
            </div>
            <Field label="Name" value={existing.name} />
            <Field label="Dept" value={existing.dept} />
            <Field label="Email" value={existing.email} />
          </div>
          <div>
            <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--gold)', marginBottom: 8, fontFamily: 'var(--font-ibm-plex-mono)' }}>
              New info
            </div>
            <Field label="Name" value={patch.name} />
            <Field label="Dept" value={patch.dept} />
            <Field label="Email" value={patch.email} />
          </div>
        </div>

        <div style={{ padding: '14px 22px', borderTop: '1px solid var(--line)', display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onCancel}
            style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid var(--line-strong)', background: 'none', color: 'var(--ink-soft)', fontSize: 12, fontFamily: 'var(--font-ibm-plex-mono)', cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onCreateSeparate}
            style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid var(--line-strong)', background: 'var(--surface-alt)', color: 'var(--ink)', fontSize: 12, fontFamily: 'var(--font-ibm-plex-mono)', cursor: 'pointer' }}
          >
            Create separate contact
          </button>
          <button
            type="button"
            onClick={onMerge}
            style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: 'var(--accent)', color: '#fff', fontSize: 12, fontFamily: 'var(--font-ibm-plex-mono)', fontWeight: 600, cursor: 'pointer' }}
          >
            Merge into existing
          </button>
        </div>
      </div>
    </div>
  )
}
