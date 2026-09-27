// TraceOp is for Northeastern students, so accounts are restricted to Northeastern
// email domains. This is the app-level gate (enforced in the auth server actions);
// supabase/restrict-email-domain.sql adds the same rule at the database level so it
// cannot be bypassed by calling the auth API directly.

export const ALLOWED_EMAIL_DOMAINS = ['northeastern.edu', 'neu.edu', 'husky.neu.edu']

/** True only for a Northeastern email (the allowed domains or any subdomain of them). */
export function isNortheasternEmail(email: string): boolean {
  const at = email.lastIndexOf('@')
  if (at < 0) return false
  const domain = email.slice(at + 1).trim().toLowerCase()
  if (!domain) return false
  return ALLOWED_EMAIL_DOMAINS.some(d => domain === d || domain.endsWith('.' + d))
}

export const NEU_EMAIL_HINT = 'Use your Northeastern email, for example name@northeastern.edu.'
