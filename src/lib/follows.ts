'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Company } from './types'

const KEY = 'veleye-follows-v1'

// Starter set — companies whose public ATS boards the feed pulls from.
// The user edits this list; nothing is scraped, only each board's public JSON.
export const DEFAULT_FOLLOWS: Company[] = [
  { source: 'greenhouse', slug: 'stripe', label: 'Stripe' },
  { source: 'greenhouse', slug: 'databricks', label: 'Databricks' },
  { source: 'ashby', slug: 'ramp', label: 'Ramp' },
  { source: 'ashby', slug: 'openai', label: 'OpenAI' },
  { source: 'lever', slug: 'palantir', label: 'Palantir' },
]

function load(): Company[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_FOLLOWS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_FOLLOWS
  } catch {
    return DEFAULT_FOLLOWS
  }
}

function save(list: Company[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch {}
}

export function useFollows() {
  const [companies, setCompanies] = useState<Company[] | null>(null)
  useEffect(() => { setCompanies(load()) }, [])

  const add = useCallback((c: Company) => {
    setCompanies(prev => {
      const base = prev ?? []
      if (base.some(x => x.slug === c.slug && x.source === c.source)) return base
      const next = [...base, c]
      save(next)
      return next
    })
  }, [])

  const remove = useCallback((slug: string, source: string) => {
    setCompanies(prev => {
      const next = (prev ?? []).filter(x => !(x.slug === slug && x.source === source))
      save(next)
      return next
    })
  }, [])

  return { companies, add, remove }
}
