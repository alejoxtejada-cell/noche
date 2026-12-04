import { ApiError } from '../lib/api'
import type { TFunction } from './translate'

const BY_MESSAGE: Record<string, string> = {
  'No pudimos completar eso': 'errors.FALLBACK',
  'Ese correo ya está registrado': 'errors.CORREO_USADO',
  'Correo o contraseña incorrectos': 'errors.CREDENCIALES',
  'Máximo 6 fotos': 'errors.FOTOS_MAX',
  'Ese perfil no tiene fotos': 'errors.FOTOS_NONE',
  'Falta la foto': 'errors.FOTO_MISSING',
  'Foto no encontrada': 'errors.FOTO_NOT_FOUND',
  'Local no encontrado': 'errors.LOCAL',
  'Ubicación inválida': 'errors.UBICACION',
  'Falta la ubicación. Si negaste el permiso, puedes entrar sin verificar.': 'errors.SIN_UBICACION',
  'Acción inválida': 'errors.ACCION',
  'No puedes elegirte': 'errors.PROPIO',
  'Primero entra a un local': 'errors.SIN_CHECKIN',
  'Esa persona no está en tu local esta noche': 'errors.OTRO_LOCAL',
  'No puedes ver a esta persona': 'errors.BLOQUEO_SEE',
  'Este chat está bloqueado': 'errors.BLOQUEO_CHAT',
  'No puedes escribir en este chat': 'errors.BLOQUEO_WRITE',
  'Ya decidiste sobre este perfil': 'errors.YA_DECIDISTE',
  'Escribe un mensaje de hasta 1000 caracteres': 'errors.MENSAJE',
  'Este match expiró porque nadie escribió en 24 horas': 'errors.MATCH_EXPIRADO',
  'Esperando que la lobita escriba': 'errors.MUJER_PRIMERO',
  'Persona inválida': 'errors.USUARIO',
  'Persona no encontrada': 'errors.USUARIO_MISSING',
  'Cuéntanos el motivo en una frase': 'errors.MOTIVO',
  'La foto pesa más de 5 MB': 'errors.PESO',
  'Sesión inválida': 'errors.SESION',
  'Error interno': 'errors.INTERNO',
  'Correo inválido': 'errors.CORREO',
  'La contraseña debe tener entre 8 y 72 caracteres': 'errors.CLAVE',
  'El nombre debe tener entre 2 y 40 caracteres': 'errors.NOMBRE_LEN',
  'Escribe tu nombre': 'errors.NOMBRE',
  'Tienes que tener 18 años o más': 'errors.EDAD',
  'Fecha inválida': 'errors.FECHA',
  'Elige un signo': 'errors.SIGNO',
  'Elige un elemento': 'errors.ELEMENTO',
  'Elige una orientación': 'errors.ORIENTACION',
  'No coinciden las orientaciones': 'errors.ORIENTACION_MATCH',
  'Elige lobita, lobito u otro': 'errors.GENERO',
  'Escribe una bio corta': 'errors.BIO',
  'La bio debe tener entre 1 y 280 caracteres': 'errors.BIO_LEN',
  'Elige a quién te interesa conocer': 'errors.INTERES',
  'El interés solo puede ser lobita, lobito u otro': 'errors.INTERES_KIND',
  'Match no encontrado': 'errors.MATCH',
  'Recibimos tu reporte. Gracias por avisar.': 'chat.reportThanks',
  'Sin conexión con el servidor. Revisa que el backend esté en el puerto 4721.': 'errors.CONNECTION',
}

const BY_CODE: Record<string, string> = {
  CORREO_USADO: 'errors.CORREO_USADO',
  CREDENCIALES: 'errors.CREDENCIALES',
  FOTO: 'errors.FOTO_MISSING',
  LOCAL: 'errors.LOCAL',
  UBICACION: 'errors.UBICACION',
  SIN_UBICACION: 'errors.SIN_UBICACION',
  ACCION: 'errors.ACCION',
  PROPIO: 'errors.PROPIO',
  SIN_CHECKIN: 'errors.SIN_CHECKIN',
  OTRO_LOCAL: 'errors.OTRO_LOCAL',
  YA_DECIDISTE: 'errors.YA_DECIDISTE',
  MENSAJE: 'errors.MENSAJE',
  MATCH_EXPIRADO: 'errors.MATCH_EXPIRADO',
  MUJER_PRIMERO: 'errors.MUJER_PRIMERO',
  MOTIVO: 'errors.MOTIVO',
  PESO: 'errors.PESO',
  SESION: 'errors.SESION',
  INTERNO: 'errors.INTERNO',
  CORREO: 'errors.CORREO',
  CLAVE: 'errors.CLAVE',
  NOMBRE: 'errors.NOMBRE',
  EDAD: 'errors.EDAD',
  GENERO: 'errors.GENERO',
  BIO: 'errors.BIO',
  INTERES: 'errors.INTERES',
  MATCH: 'errors.MATCH',
}

export function translateApiError(err: unknown, t: TFunction, fallbackKey: string): string {
  if (!(err instanceof ApiError)) return t(fallbackKey)
  if (err.status === 0) return t('errors.CONNECTION')
  if (err.code === 'LEJOS') {
    return t('errors.LEJOS', { meters: err.metros ?? '—', radius: err.radioMetros ?? 150 })
  }
  const byMessage = BY_MESSAGE[err.message]
  if (byMessage) return t(byMessage)
  const byCode = err.code ? BY_CODE[err.code] : undefined
  if (byCode) return t(byCode)
  return t(fallbackKey)
}

export function translateServerMessage(message: string, t: TFunction): string {
  const key = BY_MESSAGE[message]
  return key ? t(key) : message
}

export function translateEtiqueta(value: string, t: TFunction): string {
  if (value === 'Ubicación verificada') return t('feed.verified')
  if (value === 'Sin verificar') return t('feed.unverified')
  return value
}
