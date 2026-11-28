export type Gender = 'mujer' | 'hombre' | 'otro'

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
  bio: string
  interestedIn: Gender[]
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

export const GENDER_LABEL: Record<Gender, string> = {
  mujer: 'Mujer',
  hombre: 'Hombre',
  otro: 'Otro',
}

export function buscaLabel(genders: Gender[]): string {
  const names = genders.map((gender) => (gender === 'mujer' ? 'mujeres' : gender === 'hombre' ? 'hombres' : 'otros'))
  if (names.length === 0) return 'sin preferencia'
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
}
