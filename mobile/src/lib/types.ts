import type { TFunction } from '../i18n/translate'
import type { ElementName, Sign } from './zodiac'

export type Gender = 'mujer' | 'hombre' | 'otro'
export type Orientation = 'gay' | 'lesbiana' | 'bisexual' | 'heterosexual'

export type Photo = { id: string; url: string }

export type Checkin = {
  venueId: string
  venueName: string
  district: string
  verificado: boolean
  etiqueta: string
  expira: string
  desde: string
}

export type User = {
  id: string
  email: string
  name: string
  age: number
  gender: Gender
  orientation: Orientation | null
  bio: string
  interestedIn: Gender[]
  birthDate: string | null
  zodiac: Sign | null
  zodiacPriority: boolean
  zodiacElements: ElementName[]
  zodiacSigns: Sign[]
  photos: Photo[]
  checkin: Checkin | null
}

export type Venue = {
  id: string
  name: string
  district: string
  address: string
  lat: number
  lng: number
  blurb: string
  ejemplo: boolean
}

export type Person = {
  id: string
  name: string
  age: number
  gender: Gender
  bio: string
  interestedIn: Gender[]
  photos: Photo[]
  verificado: boolean
  local: string
  distrito: string
  birthDate: string | null
  zodiac: Sign | null
  compatibilidad: number
}

export type MatchPreview = {
  body: string
  senderId: string
  createdAt: string
}

export type MatchPerson = {
  id: string
  name: string
  age: number
  gender: Gender
  bio: string
  photos: Photo[]
}

export type Match = {
  id: string
  creado: string
  expira: string | null
  estado: 'activo' | 'expirado'
  puedesEscribir: boolean
  esperandoElla: boolean
  local: string
  distrito: string
  ultimo: MatchPreview | null
  otraPersona: MatchPerson
}

export type ChatMessage = {
  id: string
  matchId: string
  senderId: string
  body: string
  createdAt: string
}

export const GENDERS: Gender[] = ['mujer', 'hombre', 'otro']

export function genderLabel(gender: Gender, t: TFunction): string {
  if (gender === 'mujer') return t('brand.lobita')
  if (gender === 'hombre') return t('brand.lobito')
  return t('brand.other')
}

export function lemas(interests: Gender[] | null, t: TFunction): string[] {
  const ambos = [t('brand.sloganLobita'), t('brand.sloganLobito')]
  if (!interests) return ambos
  const lobita = interests.includes('mujer')
  const lobito = interests.includes('hombre')
  if (lobita && !lobito) return [t('brand.sloganLobita')]
  if (lobito && !lobita) return [t('brand.sloganLobito')]
  return ambos
}

export function buscaLabel(genders: Gender[], t: TFunction): string {
  const names = genders.map((gender) =>
    gender === 'mujer' ? t('brand.lobitas') : gender === 'hombre' ? t('brand.lobitos') : t('brand.others'),
  )
  if (names.length === 0) return t('brand.noPreference')
  if (names.length === 1) return names[0]
  return t('brand.joinAnd', { left: names.slice(0, -1).join(', '), right: names[names.length - 1] })
}
