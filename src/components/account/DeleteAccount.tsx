'use client'

import { useState } from 'react'
import { deleteAccount } from '@/app/(app)/account/actions'

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'

export default function DeleteAccount() {
  const [confirm, setConfirm] = useState('')
  const [pending, setPending] = useState(false)
  const ready = confirm.trim().toUpperCase() === 'DELETE'

  return (
    <div style={{ background: 'var(--surface)', border: '1px solid color-mix(in srgb, var(--danger) 40%, var(--line))', borderRadius: 16, padding: 24 }}>
      <h2 style={{ fontFamily: grotesk, fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--danger)' }}>Delete account</h2>
      <p style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)', margin: '8px 0 16px', lineHeight: 1.6 }}>
        This permanently removes your account and everything tied to it: your profile, the professors you track, saved co-op jobs, and your activity. This cannot be undone.
      </p>

      <label style={{ display: 'block', marginBottom: 14 }}>
        <span style={{ fontFamily: mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-soft)' }}>
          Type DELETE to confirm
        </span>
        <input
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          placeholder="DELETE"
          autoComplete="off"
          style={{ width: '100%', marginTop: 5, padding: '9px 12px', borderRadius: 9, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 14 }}
        />
      </label>

      <form action={deleteAccount} onSubmit={() => setPending(true)}>
        <button
          type="submit"
          disabled={!ready || pending}
          style={{
            padding: '10px 18px', borderRadius: 9, border: 'none',
            background: ready ? 'var(--danger)' : 'color-mix(in srgb, var(--danger) 30%, var(--surface-alt))',
            color: ready ? 'var(--ink)' : 'var(--ink-muted)',
            fontFamily: grotesk, fontWeight: 600, fontSize: 14,
            cursor: ready && !pending ? 'pointer' : 'not-allowed',
          }}
        >
          {pending ? 'Deleting…' : 'Delete my account permanently'}
        </button>
      </form>
    </div>
  )
}
