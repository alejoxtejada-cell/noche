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
  mujer: 'Lobita',
  hombre: 'Lobito',
  otro: 'Otro',
}

export function lemas(interests: Gender[] | null): string[] {
  const ambos = ['Encuentra tu lobita', 'Encuentra tu lobito']
  if (!interests) return ambos
  const lobita = interests.includes('mujer')
  const lobito = interests.includes('hombre')
  if (lobita && !lobito) return ['Encuentra tu lobita']
  if (lobito && !lobita) return ['Encuentra tu lobito']
  return ambos
}

export function buscaLabel(genders: Gender[]): string {
  const names = genders.map((gender) => (gender === 'mujer' ? 'lobitas' : gender === 'hombre' ? 'lobitos' : 'otros'))
  if (names.length === 0) return 'sin preferencia'
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
}
