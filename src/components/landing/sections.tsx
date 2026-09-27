'use client'

import type { ReactNode } from 'react'
import { Reveal } from './Reveal'
import TornadoLogo from '@/components/TornadoLogo'

const sw = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

const inter = 'var(--font-inter), Inter, sans-serif'
const mono = 'var(--font-ibm-plex-mono), monospace'

function SectionHead({ eyebrow, title, accent, sub }: { eyebrow: string; title: string; accent?: string; sub?: string }) {
  return (
    <Reveal style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 44px' }}>
      <div className="t-eyebrow">{eyebrow}</div>
      <h2 className="t-h2" style={{ margin: '12px 0 0' }}>
        {title}{accent ? <> <span className="t-accent">{accent}</span></> : null}
      </h2>
      {sub && <p className="t-body" style={{ margin: '14px auto 0', maxWidth: 520 }}>{sub}</p>}
    </Reveal>
  )
}

const STEPS = [
  { n: '01', t: 'Set your verified profile', b: 'Upload your resume once. TraceOp locks in your real skills, gaps, and eligibility as the ground truth every draft must obey.' },
  { n: '02', t: 'Discover fit-scored roles & faculty', b: 'Live co-op roles from public boards and 2,649 Northeastern faculty, each scored to your profile with the matched keywords shown.' },
  { n: '03', t: 'Act on your next move', b: 'The dashboard ranks what needs you now. Draft honest outreach, track every reply, and never let a follow-up go cold.' },
]

export function HowItWorks() {
  return (
    <section id="how" style={{ maxWidth: 1120, margin: '0 auto', padding: '72px 24px 40px' }}>
      <SectionHead eyebrow="How it works" title="From resume to" accent="offer" sub="Three moves. No spreadsheets, no guesswork, no fabrication." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(268px, 1fr))', gap: 18 }}>
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 0.08}>
            <div style={{ height: '100%', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: '28px 26px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 40, height: 40, padding: '0 12px', borderRadius: 10, background: 'var(--accent-soft)', border: '1px solid var(--line-strong)', fontFamily: inter, fontWeight: 700, fontSize: 17, color: 'var(--accent-bright)' }}>{s.n}</div>
              <div className="t-h3" style={{ marginTop: 16 }}>{s.t}</div>
              <p className="t-body" style={{ margin: '9px 0 0', fontSize: 15 }}>{s.b}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

const TOOLKIT: { svg: ReactNode; name: string; desc: string }[] = [
  { name: 'Overview', desc: 'A live dashboard that ranks your single next move across everything.', svg: <svg viewBox="0 0 24 24" width="17" height="17" {...sw}><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></svg> },
  { name: 'Jobs', desc: 'Fit-scored co-op roles from public boards, eligibility and sponsor aware.', svg: <svg viewBox="0 0 24 24" width="17" height="17" {...sw}><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/></svg> },
  { name: 'Faculty', desc: '2,649 NEU faculty, filter by college, department, campus and fit.', svg: <svg viewBox="0 0 24 24" width="17" height="17" {...sw}><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5"/></svg> },
  { name: 'Papers', desc: 'Decode any arXiv paper into a builder’s brief you can act on.', svg: <svg viewBox="0 0 24 24" width="17" height="17" {...sw}><path d="M12 6.5C10.5 5 7.5 4.4 4 5v13c3.5-.6 6.5 0 8 1.5 1.5-1.5 4.5-2.1 8-1.5V5c-3.5-.6-6.5 0-8 1.5Z"/><path d="M12 6.5V20"/></svg> },
  { name: 'Outreach', desc: 'Draft grounded emails and send them from your own inbox.', svg: <svg viewBox="0 0 24 24" width="17" height="17" {...sw}><path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-8-8-4 18.5-6Z"/></svg> },
  { name: 'Co-op', desc: 'Assess a job, get a pitch, and tailor your resume, honestly.', svg: <svg viewBox="0 0 24 24" width="17" height="17" {...sw}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.6" fill="currentColor"/></svg> },
  { name: 'Resume', desc: 'Upload a master resume, get a tailored one, every bullet traceable.', svg: <svg viewBox="0 0 24 24" width="17" height="17" {...sw}><path d="M6 2h8l4 4v16H6Z"/><path d="M14 2v4h4"/><path d="M9 13h6M9 17h6"/></svg> },
  { name: 'Eligibility-first', desc: 'Visa, CPT/OPT and graduation aware, so you never chase a role you cannot take.', svg: <svg viewBox="0 0 24 24" width="17" height="17" {...sw}><path d="M12 3 5 6v5c0 4 3 7 7 8 4-1 7-4 7-8V6Z"/><path d="M9 12l2 2 4-4"/></svg> },
]

export function Toolkit() {
  return (
    <section style={{ maxWidth: 1120, margin: '0 auto', padding: '48px 24px 8px' }}>
      <SectionHead eyebrow="The complete toolkit" title="One workspace," accent="end to end" sub="Every step of the RA/TA and co-op hunt lives in one place, so nothing slips through the cracks." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(248px, 1fr))', gap: 1, background: 'var(--line)', border: '1px solid var(--line)', borderRadius: 16, overflow: 'hidden' }}>
        {TOOLKIT.map((t, i) => (
          <Reveal key={t.name} delay={i * 0.05}>
            <div style={{ height: '100%', background: 'var(--surface)', padding: '20px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'inline-flex', width: 34, height: 34, borderRadius: 9, border: '1px solid var(--line-strong)', background: 'var(--accent-soft)', color: 'var(--accent)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{t.svg}</span>
                <span className="t-h3" style={{ fontSize: 17 }}>{t.name}</span>
              </div>
              <p className="t-body" style={{ margin: '11px 0 0', fontSize: 15 }}>{t.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

const TRUST = [
  { t: 'Never fabricates', b: 'Every resume bullet traces to a fact you control. Missing evidence becomes a gap to answer, not an invention.' },
  { t: 'Sanctioned sources only', b: 'OpenAlex, public ATS boards, NSF and NIH. No scraping of gated data, no LinkedIn harvesting, no grey-area feeds.' },
  { t: 'Eligibility first', b: 'Drafts respect your real status (visa, CPT/OPT, graduation) so you never pitch a role you cannot take.' },
  { t: 'Private to your account', b: 'Your profile and pipeline live in your own account, isolated by row level security. One account can never read another.' },
]

export function TrustSection() {
  return (
    <section id="trust" style={{ position: 'relative', padding: '72px 24px' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(47,224,138,0.07) 0%, transparent 60%)' }} />
      <div style={{ position: 'relative', maxWidth: 1120, margin: '0 auto' }}>
        <SectionHead eyebrow="Honest by design" title="Trust you can" accent="verify" sub="An operator that tells you the truth, even when the truth is a gap." />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(252px, 1fr))', gap: 18 }}>
          {TRUST.map((c, i) => (
            <Reveal key={c.t} delay={i * 0.07}>
              <div style={{ height: '100%', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: '24px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: 'var(--accent)', display: 'inline-flex', flexShrink: 0 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg></span>
                  <span className="t-h3" style={{ fontSize: 17 }}>{c.t}</span>
                </div>
                <p className="t-body" style={{ margin: '11px 0 0', fontSize: 15 }}>{c.b}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CTASection() {
  return (
    <section style={{ padding: '40px 24px 96px' }}>
      <Reveal style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 22, border: '1px solid var(--line-strong)', background: 'linear-gradient(120deg, #08130E 0%, #0C1A16 50%, #091512 100%)', padding: 'clamp(40px, 6vw, 68px) 32px', textAlign: 'center' }}>
          <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 0%, rgba(47,224,138,0.22) 0%, transparent 60%)' }} />
          <div style={{ position: 'relative' }}>
            <h2 className="t-h2" style={{ margin: 0 }}>
              Run your search like an <span className="t-accent">operator</span>
            </h2>
            <p className="t-lead" style={{ margin: '16px auto 0', maxWidth: 500, fontSize: 17 }}>
              Create your free account and see your next move in seconds. Your data stays private to you.
            </p>
            <a href="/signup" className="ui-btn" style={{ display: 'inline-block', marginTop: 28, padding: '14px 28px', borderRadius: 12, background: 'var(--accent)', color: '#04120B', fontFamily: inter, fontWeight: 600, fontSize: 15.5, textDecoration: 'none', border: '1px solid var(--accent)', boxShadow: 'var(--glow-accent)' }}>
              Create your account →
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

export function Footer() {
  return (
    <footer style={{ borderTop: '1px solid var(--line)', padding: '32px 24px' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <TornadoLogo size={20} />
          <span style={{ fontFamily: inter, fontWeight: 700, fontSize: 15, letterSpacing: '-0.02em', color: 'var(--ink)' }}>Trace<span style={{ color: 'var(--accent-bright)' }}>Op</span></span>
          <span style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', marginLeft: 8 }}>Opportunity, in one place</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <div style={{ display: 'flex', gap: 16, fontFamily: inter, fontSize: 13 }}>
            <a href="/privacy" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Privacy</a>
            <a href="/terms" style={{ color: 'var(--ink-soft)', textDecoration: 'none' }}>Terms</a>
          </div>
          <div style={{ fontFamily: mono, fontSize: 11, color: 'var(--ink-muted)', textAlign: 'right', lineHeight: 1.6 }}>
            Built for Northeastern students · Public, sanctioned data only<br />Not affiliated with or endorsed by Northeastern University.
          </div>
        </div>
      </div>
    </footer>
  )
}
