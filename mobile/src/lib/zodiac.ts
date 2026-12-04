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

export type ElementName = (typeof ELEMENTS)[number]

const text = (glyph: string) => `${glyph}\uFE0E`

export const SIGN_GLYPH: Record<Sign, string> = {
  aries: text('♈'),
  taurus: text('♉'),
  gemini: text('♊'),
  cancer: text('♋'),
  leo: text('♌'),
  virgo: text('♍'),
  libra: text('♎'),
  scorpio: text('♏'),
  sagittarius: text('♐'),
  capricorn: text('♑'),
  aquarius: text('♒'),
  pisces: text('♓'),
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
  const month = Number(iso.slice(5, 7))
  const day = Number(iso.slice(8, 10))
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

export function ageOn(iso: string, today = new Date()): number {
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
