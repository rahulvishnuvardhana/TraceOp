'use client'

import { Suspense } from 'react'
import { useActionState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { signIn, type AuthState } from '../actions'
import { Card, Field, Submit, Alert, footNote } from '@/components/auth/ui'

function LoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {})
  const redirect = useSearchParams().get('redirect') || '/dashboard'
  return (
    <Card title="Sign in" sub="Welcome back. Sign in to your TraceOp account.">
      <form action={action}>
        <input type="hidden" name="redirect" value={redirect} />
        {state.error && <Alert kind="error">{state.error}</Alert>}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Submit pending={pending}>{pending ? 'Signing in…' : 'Sign in'}</Submit>
      </form>
      <div style={footNote}>
        <Link href="/forgot-password" style={{ color: 'var(--accent-bright)' }}>Forgot your password?</Link>
      </div>
      <div style={footNote}>
        New here? <Link href="/signup" style={{ color: 'var(--accent-bright)' }}>Create an account</Link>
      </div>
    </Card>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  )
}
