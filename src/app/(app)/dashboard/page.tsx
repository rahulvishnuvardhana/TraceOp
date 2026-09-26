import type { Metadata } from 'next'
import AnalyticsDashboard from '@/components/dashboard/AnalyticsDashboard'

export const metadata: Metadata = { title: 'Overview' }

export default function DashboardPage() {
  return <AnalyticsDashboard />
}
