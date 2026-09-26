import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabaseServer'
import DeleteAccount from '@/components/account/DeleteAccount'
import MemoryManager from '@/components/account/MemoryManager'

export const metadata: Metadata = { title: 'Account' }

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'
const labelStyle: React.CSSProperties = { fontFamily: mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-soft)' }
const fieldStyle: React.CSSProperties = { width: '100%', marginTop: 5, padding: '9px 12px', borderRadius: 9, background: 'var(--surface-alt)', border: '1px solid var(--line)', color: 'var(--ink-muted)', fontFamily: 'var(--font-inter)', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }

export default async function AccountPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: p } = await supabase.from('profiles').select('name').eq('id', user!.id).single()

  return (
    <div style={{ padding: '32px 24px 80px', maxWidth: 640, margin: '0 auto' }}>
      <h1 style={{ fontFamily: grotesk, fontSize: 22, fontWeight: 700, margin: '0 0 6px' }}>Account</h1>
      <p style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)', margin: '0 0 24px', lineHeight: 1.6 }}>
        Your sign-in details. Edit the rest of your profile from the <a href="/onboarding?edit=1" style={{ color: 'var(--accent-bright)' }}>profile page</a>.
      </p>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 24, marginBottom: 20 }}>
        <label style={{ display: 'block', marginBottom: 16 }}>
          <span style={labelStyle}>Email</span>
          <div style={fieldStyle}>
            <span>{user!.email}</span>
            <span style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)' }}>fixed</span>
          </div>
        </label>
        <label style={{ display: 'block' }}>
          <span style={labelStyle}>Name</span>
          <div style={fieldStyle}>
            <span>{p?.name || 'Not set'}</span>
            <a href="/onboarding?edit=1" style={{ fontFamily: mono, fontSize: 10, color: 'var(--accent-bright)', textDecoration: 'none' }}>edit</a>
          </div>
        </label>
      </div>

      <div style={{ marginBottom: 20 }}>
        <MemoryManager />
      </div>

      <DeleteAccount />
    </div>
  )
}
