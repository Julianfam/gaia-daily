import { shiftDateKey } from './astro.ts'

const KEY = 'gaia-daily-passport-v1'

export type Passport = {
  unlocked: string[]
  lastDate: string | null
  streak: number
}

const EMPTY: Passport = { unlocked: [], lastDate: null, streak: 0 }

function sanitize(value: unknown): Passport {
  if (!value || typeof value !== 'object') return { ...EMPTY }
  const record = value as Partial<Passport>
  const unlocked = Array.isArray(record.unlocked)
    ? record.unlocked.filter((item): item is string => typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item))
    : []
  return {
    unlocked: [...new Set(unlocked)].sort(),
    lastDate: typeof record.lastDate === 'string' ? record.lastDate : null,
    streak: typeof record.streak === 'number' && record.streak > 0 ? Math.round(record.streak) : 0,
  }
}

export function loadPassport(): Passport {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...EMPTY, unlocked: [] }
    return sanitize(JSON.parse(raw))
  } catch {
    return { ...EMPTY, unlocked: [] }
  }
}

function save(passport: Passport) {
  try {
    localStorage.setItem(KEY, JSON.stringify(passport))
  } catch {
    // Private mode and full storage still let the session continue.
  }
}

export function unlockDate(dateKey: string, current = loadPassport()): Passport {
  if (current.unlocked.includes(dateKey)) return current
  const yesterday = shiftDateKey(dateKey, -1)
  const streak = current.lastDate === yesterday ? current.streak + 1 : 1
  const next: Passport = {
    unlocked: [...current.unlocked, dateKey].sort(),
    lastDate: dateKey,
    streak,
  }
  save(next)
  return next
}

/** Streak still stands on the morning after a discovery, before today's reveal. */
export function liveStreak(passport: Passport, today: string): number {
  if (!passport.lastDate || passport.streak <= 0) return 0
  if (passport.lastDate === today) return passport.streak
  if (passport.lastDate === shiftDateKey(today, -1)) return passport.streak
  return 0
}
