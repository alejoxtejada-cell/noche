/** America/Lima is UTC−5 all year (no daylight saving). */

const LIMA_SHIFT_MS = 5 * 60 * 60 * 1000

export type LimaWall = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

export function limaWallClock(date: Date): LimaWall {
  const shifted = new Date(date.getTime() - LIMA_SHIFT_MS)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  }
}

/**
 * Check-ins belong to the current night and expire at 06:00 America/Lima.
 * Before 06:00 local, that moment is later the same morning.
 * At or after 06:00 local, it is 06:00 the next morning.
 */
export function nightExpiresAt(from: Date): Date {
  const wall = limaWallClock(from)
  let year = wall.year
  let month = wall.month
  let day = wall.day
  if (wall.hour >= 6) {
    const next = new Date(Date.UTC(year, month, day) + 24 * 60 * 60 * 1000)
    year = next.getUTCFullYear()
    month = next.getUTCMonth()
    day = next.getUTCDate()
  }
  // 06:00 Lima = 11:00 UTC
  return new Date(Date.UTC(year, month, day, 11, 0, 0, 0))
}

export const MATCH_TTL_MS = 24 * 60 * 60 * 1000

export function matchExpiresAt(createdAtIso: string): Date {
  return new Date(new Date(createdAtIso).getTime() + MATCH_TTL_MS)
}

export function isCheckinActive(expiresAtIso: string, now: Date): boolean {
  return new Date(expiresAtIso).getTime() > now.getTime()
}

/** A silent match closes 24h after it was created. Any message keeps it open. */
export function isMatchOpen(createdAtIso: string, hasMessages: boolean, now: Date): boolean {
  if (hasMessages) return true
  return now.getTime() < new Date(createdAtIso).getTime() + MATCH_TTL_MS
}
