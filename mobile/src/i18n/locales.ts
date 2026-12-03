export const LOCALES = [
  { id: 'es-PE', native: 'Español (Perú)' },
  { id: 'en', native: 'English' },
  { id: 'de', native: 'Deutsch' },
  { id: 'fr', native: 'Français' },
  { id: 'zh-Hans', native: '中文（简体）' },
  { id: 'pt', native: 'Português' },
  { id: 'it', native: 'Italiano' },
  { id: 'ja', native: '日本語' },
  { id: 'ko', native: '한국어' },
  { id: 'ru', native: 'Русский' },
  { id: 'ar', native: 'العربية' },
] as const

export type Locale = (typeof LOCALES)[number]['id']

const IDS = new Set<string>(LOCALES.map((item) => item.id))

export function isLocale(value: string): value is Locale {
  return IDS.has(value)
}

export function isRTL(locale: Locale): boolean {
  return locale === 'ar'
}
