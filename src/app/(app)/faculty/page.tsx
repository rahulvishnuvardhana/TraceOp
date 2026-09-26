import type { Metadata } from 'next'
import FacultyFeed from '@/components/faculty/FacultyFeed'

export const metadata: Metadata = { title: 'Faculty' }

export default function FacultyPage() {
  return <FacultyFeed />
}
