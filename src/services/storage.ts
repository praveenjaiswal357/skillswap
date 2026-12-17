import type { Page, StudentIdentity } from '../types'

export const storageKeys = {
  activePage: 'skillswap:active-page',
  savedStudents: 'skillswap:saved-students',
  activeMember: 'skillswap:active-member',
  studentIdentity: 'skillswap:student-identity',
  wallets: 'skillswap:wallets',
  bookings: 'skillswap:bookings',
  reviews: 'skillswap:reviews',
} as const

export type StorageValidator<T> = (value: unknown) => value is T

export function readStoredValue<T>(key: string, fallback: T, validate?: StorageValidator<T>): T {
  try {
    if (typeof window === 'undefined') return fallback
    const stored = window.localStorage.getItem(key)
    if (stored === null) return fallback
    const value: unknown = JSON.parse(stored)
    return !validate || validate(value) ? value as T : fallback
  } catch {
    return fallback
  }
}

export function writeStoredValue<T>(key: string, value: T): boolean {
  try {
    if (typeof window === 'undefined') return false
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** Seed defaults only when the key is absent; preserve both valid and invalid existing entries. */
export function seedStoredValueIfMissing<T>(key: string, value: T): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem(key) === null) {
      writeStoredValue(key, value)
    }
  } catch {
    // Storage may be disabled or unavailable. The in-memory defaults still work.
  }
}

/** Synchronously writes related localStorage values together, rolling back if any write fails. */
export function writeStoredBatch(entries: readonly (readonly [string, unknown])[]): boolean {
  try {
    if (typeof window === 'undefined') return false
    const previous = entries.map(([key]) => [key, window.localStorage.getItem(key)] as const)
    try {
      for (const [key, value] of entries) window.localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch {
      for (const [key, value] of previous) {
        try {
          if (value === null) window.localStorage.removeItem(key)
          else window.localStorage.setItem(key, value)
        } catch {
          // Best-effort rollback; keep the application state unchanged on failure.
        }
      }
      return false
    }
  } catch {
    return false
  }
}

export function isPage(value: unknown): value is Page {
  return value === 'Marketplace' || value === 'Wallet' || value === 'My Sessions' || value === 'Mentor Desk'
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export function isStudentIdentity(value: unknown): value is StudentIdentity {
  if (typeof value !== 'object' || value === null) return false
  const identity = value as Partial<StudentIdentity>
  return typeof identity.rollNumber === 'string'
    && /^\d{10}$/.test(identity.rollNumber)
}
