'use server'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabaseServer'
import { isNortheasternEmail, NEU_EMAIL_HINT } from '@/lib/authDomain'

export interface AuthState {
  error?: string
  message?: string
}

async function siteUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL
  const h = await headers()
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3002'
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

function readCreds(formData: FormData) {
  return {
    email: String(formData.get('email') || '').trim().toLowerCase(),
    password: String(formData.get('password') || ''),
    name: String(formData.get('name') || '').trim(),
    redirectTo: String(formData.get('redirect') || '/dashboard'),
  }
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password, redirectTo } = readCreds(formData)
  if (!email || !password) return { error: 'Please enter your email and password.' }
  if (!isNortheasternEmail(email)) return { error: `TraceOp is for Northeastern students. ${NEU_EMAIL_HINT}` }
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: error.message }
  redirect(redirectTo && redirectTo.startsWith('/') ? redirectTo : '/dashboard')
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password, name } = readCreds(formData)
  if (!email || !password) return { error: 'Please enter your email and a password.' }
  if (!isNortheasternEmail(email)) return { error: `Sign-ups are limited to Northeastern students. ${NEU_EMAIL_HINT}` }
  if (password.length < 8) return { error: 'Password must be at least 8 characters.' }
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
      emailRedirectTo: `${await siteUrl()}/auth/confirm?next=/onboarding`,
    },
  })
  if (error) return { error: error.message }
  // If the project has email confirmation off, a session is returned right away.
  if (data.session) redirect('/onboarding')
  return { message: 'Check your email to confirm your account, then sign in.' }
}

export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email } = readCreds(formData)
  if (!email) return { error: 'Please enter your email.' }
  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteUrl()}/auth/confirm?next=/reset-password`,
  })
  // Always report success so the form does not reveal whether an email exists.
  if (error && !/rate/i.test(error.message)) return { message: 'If that email has an account, a reset link is on its way.' }
  return { message: 'If that email has an account, a reset link is on its way.' }
}

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get('password') || '')
  if (password.length < 8) return { error: 'Password must be at least 8 characters.' }
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: error.message }
  redirect('/dashboard')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
