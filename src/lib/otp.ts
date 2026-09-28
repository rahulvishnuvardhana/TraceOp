// One-time-code helpers for Northeastern email verification. Codes are stored only
// as a salted SHA-256 hash (never in plaintext), short-lived, and attempt-limited.

import { randomInt, createHash } from 'node:crypto'

export const OTP_TTL_MS = 10 * 60 * 1000 // 10 minutes
export const OTP_MAX_ATTEMPTS = 5

export function generateCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

export function hashCode(code: string, userId: string): string {
  return createHash('sha256').update(`${code}:${userId}`).digest('hex')
}
