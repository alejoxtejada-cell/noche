import type { TFunction } from '../i18n/translate'

export function horaLima(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'America/Lima',
  }).format(new Date(iso))
}

export function cierreEn(iso: string, t: TFunction): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return t('time.closed')
  const hours = Math.floor(ms / 3_600_000)
  const minutes = Math.floor((ms % 3_600_000) / 60_000)
  if (hours <= 0) return t('time.closesMinutes', { minutes })
  return t('time.closesHours', { hours, minutes })
}

export function pistaMatch(
  input: {
    esperandoElla: boolean
    puedesEscribir: boolean
    tieneMensajes: boolean
    soyMujer: boolean
    otraGenero?: 'mujer' | 'hombre' | 'otro'
  },
  t: TFunction,
): string {
  if (input.esperandoElla) return t('match.waiting')
  if (!input.tieneMensajes && input.puedesEscribir && input.soyMujer) {
    if (input.otraGenero === 'hombre') return t('match.writeLobito')
    if (input.otraGenero === 'mujer') return t('match.writeLobita')
    return t('match.writeFirst')
  }
  if (!input.tieneMensajes && input.puedesEscribir) return t('match.youCanStart')
  return ''
}
