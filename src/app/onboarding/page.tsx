import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabaseServer'
import { saveOnboarding } from './actions'

export const metadata: Metadata = { title: 'Set up your profile' }

const mono = 'var(--font-ibm-plex-mono)'
const grotesk = 'var(--font-space-grotesk)'

const inputStyle: React.CSSProperties = {
  width: '100%', marginTop: 5, padding: '9px 12px', borderRadius: 9, background: 'var(--surface-alt)',
  border: '1px solid var(--line)', color: 'var(--ink)', fontFamily: 'var(--font-inter)', fontSize: 14,
}
const labelStyle: React.CSSProperties = { fontFamily: mono, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-soft)' }

function Row({ label, name, defaultValue, placeholder, area, required }: { label: string; name: string; defaultValue?: string; placeholder?: string; area?: boolean; required?: boolean }) {
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <span style={labelStyle}>{label}</span>
      {area
        ? <textarea name={name} defaultValue={defaultValue} placeholder={placeholder} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
        : <input name={name} defaultValue={defaultValue} placeholder={placeholder} required={required} style={inputStyle} />}
    </label>
  )
}

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams
  const editing = edit != null
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: p } = await supabase.from('profiles').select('*').eq('id', user!.id).single()
  // First run forces setup; once onboarded, this page is the profile editor (?edit).
  if (p?.onboarded && !editing) redirect('/dashboard')

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)', display: 'grid', placeItems: 'start center', padding: '48px 24px 80px', position: 'relative' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 0%, rgba(47,224,138,0.08) 0%, transparent 50%)' }} />
      <div style={{ position: 'relative', width: 'min(560px, 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, marginBottom: 20 }}>
          <span style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--accent)', color: '#04120B', display: 'grid', placeItems: 'center', fontFamily: grotesk, fontWeight: 800, fontSize: 16 }}>T</span>
          <span style={{ fontFamily: grotesk, fontWeight: 700, fontSize: 19 }}>Trace<span style={{ color: 'var(--accent-bright)' }}>Op</span></span>
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: 24, boxShadow: 'var(--shadow-float)' }}>
          <h1 style={{ fontFamily: grotesk, fontSize: 22, fontWeight: 700, margin: 0 }}>{editing ? 'Edit your profile' : 'Set up your profile'}</h1>
          <p style={{ fontFamily: mono, fontSize: 12.5, color: 'var(--ink-soft)', margin: '6px 0 20px', lineHeight: 1.6 }}>
            {editing
              ? 'Update anything except your email, which stays fixed as your account identifier. The more accurate your profile, the better every fit score and draft.'
              : 'This runs once. The more accurate your profile, the better every fit score and draft. You can edit it later, but your email stays fixed.'}
          </p>

          <div style={{ marginBottom: 14 }}>
            <span style={labelStyle}>Email</span>
            <div style={{ ...inputStyle, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{user!.email}</span>
              <span style={{ fontFamily: mono, fontSize: 10, color: 'var(--ink-muted)' }}>fixed</span>
            </div>
          </div>

          <form action={saveOnboarding}>
            <Row label="Name" name="name" defaultValue={p?.name ?? ''} placeholder="Your full name" required />
            <Row label="Program" name="program" defaultValue={p?.program ?? ''} placeholder="e.g. MS Computer Science" />
            <Row label="School" name="school" defaultValue={p?.school ?? ''} placeholder="e.g. Northeastern University" />
            <Row label="Skills" name="skills" defaultValue={p?.skills ?? ''} placeholder="e.g. Python, PyTorch, SQL" />
            <Row label="Research interests" name="research_interests" defaultValue={p?.research_interests ?? ''} placeholder="e.g. ML systems, NLP" />
            <Row label="Coursework" name="coursework" defaultValue={p?.coursework ?? ''} placeholder="Relevant courses" />
            <Row label="Eligibility" name="eligibility" defaultValue={p?.eligibility ?? ''} placeholder="e.g. F-1, CPT eligible, grad May 2028" />
            <Row label="GitHub URL" name="github_url" defaultValue={p?.github_url ?? ''} placeholder="https://github.com/you" />
            <Row label="Resume highlights" name="resume_highlights" defaultValue={p?.resume_highlights ?? ''} placeholder="A few lines on your strongest experience" area />
            <Row label="Anything else" name="extra_context" defaultValue={p?.extra_context ?? ''} placeholder="Context that helps the AI draft for you" area />
            <button type="submit" style={{ width: '100%', padding: '10px 16px', borderRadius: 9, background: 'var(--accent)', color: '#04120B', border: 'none', fontFamily: grotesk, fontWeight: 600, fontSize: 14, cursor: 'pointer', marginTop: 4 }}>
              {editing ? 'Save changes' : 'Save and continue'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
