'use client'

import { motion, useReducedMotion } from 'motion/react'
import { Reveal } from './Reveal'

const inter = 'var(--font-inter), Inter, sans-serif'
const EASE = [0.22, 1, 0.36, 1] as const

export interface Feature {
  eyebrow: string
  title: string
  accent?: string
  body: string
  bullets: string[]
  shot: string
  alt: string
  reverse?: boolean
}

export default function FeatureSection({ eyebrow, title, accent, body, bullets, shot, alt, reverse }: Feature) {
  const reduce = useReducedMotion()
  return (
    <section style={{ maxWidth: 1120, margin: '0 auto', padding: '48px 24px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 48, alignItems: 'center' }}>
        {/* Copy */}
        <Reveal style={{ order: reverse ? 2 : 1 }}>
          <div className="t-eyebrow">{eyebrow}</div>
          <motion.div
            aria-hidden
            className="motion-cut"
            style={{ height: 2, width: 48, background: 'var(--accent)', margin: '14px 0 18px', borderRadius: 2 }}
            initial={reduce ? undefined : { scaleX: 0 }}
            whileInView={reduce ? undefined : { scaleX: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: EASE }}
          />
          <h2 className="t-h2" style={{ margin: 0 }}>
            {title}{accent ? <> <span className="t-accent">{accent}</span></> : null}
          </h2>
          <p className="t-body" style={{ margin: '16px 0 0', maxWidth: 470 }}>{body}</p>
          <ul style={{ listStyle: 'none', padding: 0, margin: '20px 0 0', display: 'flex', flexDirection: 'column', gap: 11 }}>
            {bullets.map((b, i) => (
              <li key={i} style={{ display: 'flex', gap: 11, alignItems: 'flex-start', fontFamily: inter, fontSize: 15, lineHeight: 1.5, color: 'var(--ink)' }}>
                <span style={{ color: 'var(--accent)', marginTop: 3, display: 'inline-flex', flexShrink: 0 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg></span> {b}
              </li>
            ))}
          </ul>
        </Reveal>

        {/* Product shot */}
        <Reveal delay={0.1} style={{ order: reverse ? 1 : 2 }}>
          <div style={{ position: 'relative', borderRadius: 14, border: '1px solid var(--line-strong)', background: 'var(--surface)', overflow: 'hidden', boxShadow: 'var(--shadow-lg), var(--glow-accent)' }}>
            <div style={{ display: 'flex', gap: 6, padding: '9px 13px', borderBottom: '1px solid var(--line)', background: 'var(--surface-alt)' }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: '#F2555A' }} />
              <span style={{ width: 8, height: 8, borderRadius: 999, background: '#F5B34B' }} />
              <span style={{ width: 8, height: 8, borderRadius: 999, background: '#2FE08A' }} />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shot} alt={alt} loading="lazy" decoding="async" width={1440} height={900} style={{ display: 'block', width: '100%', height: 'auto' }} />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
