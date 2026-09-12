'use client'

import { useActionState } from 'react'
import { updatePassword, type AuthState } from '../actions'
import { Card, Field, Submit, Alert } from '@/components/auth/ui'

// Reached from the reset link (via /auth/confirm, which sets a recovery session).
export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, {})
  return (
    <Card title="Set a new password" sub="Choose a new password for your account.">
      <form action={action}>
        {state.error && <Alert kind="error">{state.error}</Alert>}
        <Field label="New password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" required />
        <Submit pending={pending}>{pending ? 'Saving…' : 'Save new password'}</Submit>
      </form>
    </Card>
  )
}
