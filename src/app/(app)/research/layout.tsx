import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = { title: 'Papers' }

export default function ResearchLayout({ children }: { children: ReactNode }) {
  return children
}
