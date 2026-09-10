'use client'

import { motion, useReducedMotion } from 'motion/react'
import type { CSSProperties, ReactNode } from 'react'

const EASE = [0.22, 1, 0.36, 1] as const

/** Fade-up-on-scroll wrapper. Honors prefers-reduced-motion (renders static). */
export function Reveal({
  children, delay = 0, y = 24, className, style, as = 'div',
}: {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
  style?: CSSProperties
  as?: 'div' | 'section' | 'li' | 'span'
}) {
  const reduce = useReducedMotion()
  const MotionTag = motion[as]
  if (reduce) {
    const Tag = as
    return <Tag className={className} style={style}>{children}</Tag>
  }
  return (
    <MotionTag
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </MotionTag>
  )
}

/** Container that staggers its Reveal children (used for the hero lines). */
export function RevealGroup({ children, className, style, stagger = 0.09, delay = 0 }: { children: ReactNode; className?: string; style?: CSSProperties; stagger?: number; delay?: number }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className} style={style}>{children}</div>
  return (
    <motion.div
      className={className}
      style={style}
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  )
}

/** A single staggered child inside RevealGroup. */
export function RevealItem({ children, className, style, y = 28 }: { children: ReactNode; className?: string; style?: CSSProperties; y?: number }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className} style={style}>{children}</div>
  return (
    <motion.div
      className={className}
      style={style}
      variants={{ hidden: { opacity: 0, y }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}
    >
      {children}
    </motion.div>
  )
}
