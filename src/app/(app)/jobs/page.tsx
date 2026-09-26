import type { Metadata } from 'next'
import JobFeed from '@/components/jobs/JobFeed'

export const metadata: Metadata = { title: 'Jobs' }

export default function JobsPage() {
  return <JobFeed />
}
