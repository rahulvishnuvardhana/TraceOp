import Link from 'next/link'
import type { Metadata } from 'next'
import ErrorScreen, { primaryBtn, ghostBtn } from '@/components/ErrorScreen'

export const metadata: Metadata = { title: 'Page not found | TraceOp' }

export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      title="Page not found"
      message="The page you are looking for does not exist or may have moved. Let us get you back on track."
      actions={
        <>
          <Link href="/" style={ghostBtn}>Go home</Link>
          <Link href="/dashboard" style={primaryBtn}>Open the dashboard</Link>
        </>
      }
    />
  )
}
