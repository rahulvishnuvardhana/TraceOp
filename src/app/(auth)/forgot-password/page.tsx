'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { requestPasswordReset, type AuthState } from '../actions'
import { Card, Field, Submit, Alert, footNote } from '@/components/auth/ui'

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {})
  return (
    <Card title="Reset your password" sub="Enter your email and we will send you a link to set a new password.">
      <form action={action}>
        {state.error && <Alert kind="error">{state.error}</Alert>}
        {state.message && <Alert kind="info">{state.message}</Alert>}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Submit pending={pending}>{pending ? 'Sending…' : 'Send reset link'}</Submit>
      </form>
      <div style={footNote}>
        <Link href="/login" style={{ color: 'var(--accent-bright)' }}>Back to sign in</Link>
      </div>
    </Card>
  )
}
