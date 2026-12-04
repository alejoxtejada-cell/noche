export const SIGNS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
] as const

export type Sign = (typeof SIGNS)[number]

export const ELEMENTS = ['fire', 'earth', 'air', 'water'] as const

export type Element = (typeof ELEMENTS)[number]

const ELEMENT_OF: Record<Sign, Element> = {
  aries: 'fire',
  leo: 'fire',
  sagittarius: 'fire',
  taurus: 'earth',
  virgo: 'earth',
  capricorn: 'earth',
  gemini: 'air',
  libra: 'air',
  aquarius: 'air',
  cancer: 'water',
  scorpio: 'water',
  pisces: 'water',
}

/** Aspect distance 0–6. Scores are fixed so the feed order does not drift. */
const ASPECT_SCORE: Record<number, number> = {
  0: 94, // same sign
  1: 58, // adjacent
  2: 74, // sextile
  3: 46, // square
  4: 86, // trine, same element
  5: 52, // quincunx
  6: 78, // opposite
}

export function isSign(value: unknown): value is Sign {
  return typeof value === 'string' && (SIGNS as readonly string[]).includes(value)
}

export function isElement(value: unknown): value is Element {
  return typeof value === 'string' && (ELEMENTS as readonly string[]).includes(value)
}

export function elementOf(sign: Sign): Element {
  return ELEMENT_OF[sign]
}

export function parseBirthDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  if (year < 1900 || year > 2100) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return value
}

export function signFromDate(iso: string): Sign {
  const [, monthText, dayText] = iso.split('-')
  const month = Number(monthText)
  const day = Number(dayText)
  if (month === 1 && day <= 19) return 'capricorn'
  if (month === 1 || (month === 2 && day <= 18)) return 'aquarius'
  if (month === 2 || (month === 3 && day <= 20)) return 'pisces'
  if (month === 3 || (month === 4 && day <= 19)) return 'aries'
  if (month === 4 || (month === 5 && day <= 20)) return 'taurus'
  if (month === 5 || (month === 6 && day <= 20)) return 'gemini'
  if (month === 6 || (month === 7 && day <= 22)) return 'cancer'
  if (month === 7 || (month === 8 && day <= 22)) return 'leo'
  if (month === 8 || (month === 9 && day <= 22)) return 'virgo'
  if (month === 9 || (month === 10 && day <= 22)) return 'libra'
  if (month === 10 || (month === 11 && day <= 21)) return 'scorpio'
  if (month === 11 || (month === 12 && day <= 21)) return 'sagittarius'
  return 'capricorn'
}

export function ageOn(iso: string, today: Date): number {
  const [year, month, day] = iso.split('-').map(Number)
  const wall = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(today)
  const [todayYear, todayMonth, todayDay] = wall.split('-').map(Number)
  let age = todayYear - year
  if (todayMonth < month || (todayMonth === month && todayDay < day)) age -= 1
  return age
}

export function signDistance(a: Sign, b: Sign): number {
  const delta = Math.abs(SIGNS.indexOf(a) - SIGNS.indexOf(b))
  return Math.min(delta, 12 - delta)
}

export function signScore(a: Sign, b: Sign): number {
  return ASPECT_SCORE[signDistance(a, b)]
}

function dayOfYear(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number)
  const start = Date.UTC(year, 0, 1)
  const current = Date.UTC(year, month - 1, day)
  return Math.round((current - start) / 86_400_000) + 1
}

/** Up to 6 points when birthdays fall within three weeks on the calendar. */
export function proximityBonus(a: string, b: string): number {
  const delta = Math.abs(dayOfYear(a) - dayOfYear(b))
  const circular = Math.min(delta, 366 - delta)
  if (circular >= 21) return 0
  return Math.round(6 * (1 - circular / 21))
}

export type ZodiacProfile = {
  sign: Sign | null
  birthDate: string | null
  prioritize: boolean
  elements: Element[]
  favorites: Sign[]
}

export function compatibilityScore(me: ZodiacProfile, them: ZodiacProfile): number {
  const base = me.sign && them.sign ? signScore(me.sign, them.sign) : 50
  let score = me.prioritize ? base : Math.round(base * 0.35)
  if (me.sign && them.sign && me.birthDate && them.birthDate) {
    score += proximityBonus(me.birthDate, them.birthDate)
  }
  if (them.sign && me.elements.includes(elementOf(them.sign))) score += 10
  if (them.sign && me.favorites.includes(them.sign)) score += 18
  return Math.max(0, Math.min(100, score))
}
