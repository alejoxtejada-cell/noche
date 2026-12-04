import type { ChatMessage, Gender, Match, Orientation, Person, User, Venue } from './types'
import type { ElementName, Sign } from './zodiac'

const configured = process.env.EXPO_PUBLIC_API_URL
export const API_URL = !configured || configured === 'same' ? '' : configured.replace(/\/$/, '')

export function mediaUrl(url: string): string {
  if (url.startsWith('http')) return url
  return `${API_URL}${url}`
}

export class ApiError extends Error {
  status: number
  code?: string
  metros?: number
  radioMetros?: number

  constructor(status: number, message: string, code?: string, metros?: number, radioMetros?: number) {
    super(message)
    this.status = status
    this.code = code
    this.metros = metros
    this.radioMetros = radioMetros
  }
}

type Json = Record<string, unknown>

async function request<T>(
  path: string,
  options: { method?: string; token?: string | null; body?: unknown; form?: FormData } = {},
): Promise<T> {
  const headers: Record<string, string> = {}
  if (options.token) headers.Authorization = `Bearer ${options.token}`
  let body: BodyInit | undefined
  if (options.form) {
    body = options.form
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? (body ? 'POST' : 'GET'),
      headers,
      body,
    })
  } catch {
    throw new ApiError(0, 'Sin conexión con el servidor. Revisa que el backend esté en el puerto 4721.')
  }
  const data = (await response.json().catch(() => ({}))) as Json & {
    error?: string
    code?: string
    metros?: number
    radioMetros?: number
  }
  if (!response.ok) {
    throw new ApiError(response.status, data.error || 'No pudimos completar eso', data.code, data.metros, data.radioMetros)
  }
  return data as T
}

export const api = {
  locales: () => request<{ aviso: string; locales: Venue[] }>('/api/locales'),
  registro: (body: {
    email: string
    password: string
    name: string
    age?: number
    birthDate?: string
    zodiac?: Sign
    orientation?: Orientation
    gender: Gender
    bio: string
    interestedIn?: Gender[]
  }) => request<{ token: string; usuario: User }>('/api/auth/registro', { body }),
  login: (email: string, password: string) =>
    request<{ token: string; usuario: User }>('/api/auth/login', { body: { email, password } }),
  me: (token: string) => request<{ usuario: User }>('/api/me', { token }),
  update: (
    token: string,
    body: Partial<
      Pick<User, 'name' | 'age' | 'gender' | 'bio' | 'interestedIn' | 'birthDate' | 'zodiac' | 'zodiacPriority' | 'orientation'>
    > & { zodiacElements?: ElementName[]; zodiacSigns?: Sign[] },
  ) => request<{ usuario: User }>('/api/me', { method: 'PATCH', token, body }),
  foto: (token: string, form: FormData) => request<{ usuario: User }>('/api/me/fotos', { token, form }),
  borrarFoto: (token: string, id: string) => request<{ usuario: User }>(`/api/me/fotos/${id}`, { method: 'DELETE', token }),
  checkin: (token: string, body: { venueId: string; latitude?: number; longitude?: number; manual?: boolean }) =>
    request<{ usuario: User }>('/api/checkin', { token, body }),
  salir: (token: string) => request<{ usuario: User }>('/api/checkin', { method: 'DELETE', token }),
  feed: (token: string) =>
    request<{
      local: { id: string; name: string; district: string; verificado: boolean; expira: string } | null
      gente: Person[]
    }>('/api/feed', { token }),
  swipe: (token: string, userId: string, action: 'like' | 'pass') =>
    request<{ action: string; matchId: string | null; match: Match | null }>('/api/swipes', {
      token,
      body: { userId, action },
    }),
  matches: (token: string) => request<{ matches: Match[] }>('/api/matches', { token }),
  match: (token: string, id: string) => request<{ match: Match; mensajes: ChatMessage[] }>(`/api/matches/${id}`, { token }),
  mensaje: (token: string, id: string, body: string) =>
    request<{ mensaje: ChatMessage; match: Match }>(`/api/matches/${id}/mensajes`, { token, body: { body } }),
  bloquear: (token: string, userId: string) => request<{ ok: boolean }>('/api/bloqueos', { token, body: { userId } }),
  reportar: (token: string, userId: string, reason: string) =>
    request<{ ok: boolean; mensaje: string }>('/api/reportes', { token, body: { userId, reason } }),
}
