'use client'

import { useEffect, useState } from 'react'
import { Reveal } from './Reveal'

interface Testimonial { id: string; display_name: string; quote: string; rating: number | null }

function Stars({ n }: { n: number }) {
  return (
    <div style={{ display: 'flex', gap: 3 }} aria-label={`${n} out of 5`}>
      {[1, 2, 3, 4, 5].map(i => (
        <svg key={i} width="15" height="15" viewBox="0 0 24 24" aria-hidden
          fill={i <= n ? 'var(--accent)' : 'none'} stroke={i <= n ? 'var(--accent)' : 'var(--line-strong)'} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z" />
        </svg>
      ))}
    </div>
  )
}

export default function Testimonials() {
  const [list, setList] = useState<Testimonial[] | null>(null)
  useEffect(() => {
    let alive = true
    fetch('/api/testimonials')
      .then(r => r.json())
      .then(d => { if (alive) setList(Array.isArray(d.testimonials) ? d.testimonials : []) })
      .catch(() => { if (alive) setList([]) })
    return () => { alive = false }
  }, [])

  // Render nothing until there is at least one real, approved testimonial.
  if (!list || list.length === 0) return null

  return (
    <section id="testimonials" style={{ maxWidth: 1120, margin: '0 auto', padding: '72px 24px' }}>
      <Reveal style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 44px' }}>
        <div className="t-eyebrow">Testimonials</div>
        <h2 className="t-h2" style={{ margin: '12px 0 0' }}>What students <span className="t-accent">say</span></h2>
        <p className="t-body" style={{ margin: '14px auto 0', maxWidth: 520 }}>Real feedback from people using TraceOp for their RA/TA and co-op search.</p>
      </Reveal>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        {list.map((t, i) => (
          <Reveal key={t.id} delay={i * 0.06}>
            <figure style={{ height: '100%', margin: 0, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 16, padding: '24px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {t.rating != null && <Stars n={t.rating} />}
              <blockquote className="t-body" style={{ margin: 0, color: 'var(--ink)', fontSize: 16, lineHeight: 1.6, flex: 1 }}>&ldquo;{t.quote}&rdquo;</blockquote>
              <figcaption style={{ fontFamily: 'var(--font-ibm-plex-mono), monospace', fontSize: 12.5, letterSpacing: '0.04em', color: 'var(--accent-bright)' }}>{t.display_name}</figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
