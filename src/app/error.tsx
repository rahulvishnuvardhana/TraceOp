'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import ErrorScreen, { primaryBtn, ghostBtn } from '@/components/ErrorScreen'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Surface the error for debugging. In production this shows up in the hosting logs.
    console.error(error)
  }, [error])

  return (
    <ErrorScreen
      code="500"
      title="Something went wrong"
      message={
        'An unexpected error happened while loading this page. You can try again, or head back home.' +
        (error?.digest ? ` Reference code: ${error.digest}.` : '')
      }
      actions={
        <>
          <button onClick={reset} style={primaryBtn}>Try again</button>
          <Link href="/" style={ghostBtn}>Go home</Link>
        </>
      }
    />
  )
}
