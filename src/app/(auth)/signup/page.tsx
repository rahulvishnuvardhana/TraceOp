'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { signUp, type AuthState } from '../actions'
import { Card, Field, Submit, Alert, footNote } from '@/components/auth/ui'

export default function SignupPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, {})
  return (
    <Card title="Create your account" sub="For Northeastern students. Sign up with your Northeastern email so we can verify your affiliation.">
      <form action={action}>
        {state.error && <Alert kind="error">{state.error}</Alert>}
        {state.message && <Alert kind="info">{state.message}</Alert>}
        <Field label="Name" name="name" autoComplete="name" required />
        <Field label="Northeastern email" name="email" type="email" autoComplete="email" placeholder="you@northeastern.edu" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" required />
        <Submit pending={pending}>{pending ? 'Creating account…' : 'Create account'}</Submit>
      </form>
      <div style={footNote}>
        Already have an account? <Link href="/login" style={{ color: 'var(--accent-bright)' }}>Sign in</Link>
      </div>
    </Card>
  )
}
