import type { Metadata } from 'next'
import CoopBoard from '@/components/CoopBoard'

export const metadata: Metadata = { title: 'Co-op' }

export default function CoopPage() {
  return <CoopBoard />
}
