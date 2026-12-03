import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { I18nManager, Platform } from 'react-native'
import { loadLocale, saveLocale } from '../lib/storage'
import ar from './locales/ar.json'
import de from './locales/de.json'
import en from './locales/en.json'
import esPE from './locales/es-PE.json'
import fr from './locales/fr.json'
import it from './locales/it.json'
import ja from './locales/ja.json'
import ko from './locales/ko.json'
import pt from './locales/pt.json'
import ru from './locales/ru.json'
import zhHans from './locales/zh-Hans.json'
import { isLocale, isRTL, type Locale } from './locales'
import { translate, type Dictionary, type TFunction, type Vars } from './translate'

const DICTS: Record<Locale, Dictionary> = {
  'es-PE': esPE,
  en,
  de,
  fr,
  'zh-Hans': zhHans,
  pt,
  it,
  ja,
  ko,
  ru,
  ar,
}

const SYSTEM = new Set<Locale>(['ar', 'zh-Hans', 'ja', 'ko'])

type I18nValue = {
  locale: Locale
  ready: boolean
  chosen: boolean
  rtl: boolean
  systemFont: boolean
  t: TFunction
  preview: (locale: Locale) => void
  commit: (locale?: Locale) => Promise<void>
}

const I18nContext = createContext<I18nValue | null>(null)

function applyDirection(locale: Locale) {
  const rtl = isRTL(locale)
  I18nManager.allowRTL(true)
  if (Platform.OS !== 'web') I18nManager.forceRTL(rtl)
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.dir = rtl ? 'rtl' : 'ltr'
    document.documentElement.lang = locale
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('es-PE')
  const [ready, setReady] = useState(false)
  const [chosen, setChosen] = useState(false)
  const localeRef = useRef<Locale>('es-PE')

  useEffect(() => {
    let alive = true
    loadLocale().then((saved) => {
      if (!alive) return
      if (saved && isLocale(saved)) {
        localeRef.current = saved
        applyDirection(saved)
        setLocale(saved)
        setChosen(true)
      } else {
        applyDirection('es-PE')
      }
      setReady(true)
    })
    return () => {
      alive = false
    }
  }, [])

  const preview = useCallback((next: Locale) => {
    localeRef.current = next
    applyDirection(next)
    setLocale(next)
  }, [])

  const commit = useCallback(async (next?: Locale) => {
    const value = next ?? localeRef.current
    localeRef.current = value
    applyDirection(value)
    setLocale(value)
    setChosen(true)
    await saveLocale(value)
  }, [])

  const t = useCallback<TFunction>(
    (key: string, vars?: Vars) => translate(DICTS[locale], DICTS['es-PE'], key, vars),
    [locale],
  )

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      ready,
      chosen,
      rtl: isRTL(locale),
      systemFont: Platform.OS !== 'web' && SYSTEM.has(locale),
      t,
      preview,
      commit,
    }),
    [locale, ready, chosen, t, preview, commit],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n fuera del proveedor')
  return value
}
