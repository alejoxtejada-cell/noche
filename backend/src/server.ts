import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import express, { type NextFunction, type Request, type Response } from 'express'
import cors from 'cors'
import multer from 'multer'
import { openDatabase, type DB } from './db'
import { checkPassword, hashPassword, signToken, verifyToken } from './auth'
import { CHECKIN_RADIUS_M, distanceMeters, isValidCoord } from './geo'
import { attractedTo, isOrientation, mutuallyCompatible, type Orientation } from './orientation'
import { canSendMessage, isGender, waitingForHer, type Gender } from './rules'
import {
  ageOn,
  compatibilityScore,
  isElement,
  isSign,
  parseBirthDate,
  signFromDate,
  type Element,
  type Sign,
  type ZodiacProfile,
} from './zodiac'
import { isMatchOpen, nightExpiresAt } from './time'

export class HttpError extends Error {
  status: number
  code: string
  extra?: Record<string, unknown>

  constructor(status: number, message: string, code: string, extra?: Record<string, unknown>) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

type Emit = (room: string, event: string, payload: unknown) => void

export type AppOptions = {
  dbPath: string
  uploadDir: string
  now?: () => Date
  emit?: Emit
}

type Authed = Request & { userId: string }

const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export function createApp(opts: AppOptions) {
  const db = openDatabase(opts.dbPath)
  const now = opts.now ?? (() => new Date())
  const emit: Emit = opts.emit ?? (() => {})
  fs.mkdirSync(opts.uploadDir, { recursive: true })
  fs.mkdirSync(path.join(opts.uploadDir, 'seed'), { recursive: true })

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, opts.uploadDir),
    filename: (_req, file, cb) => {
      const ext = file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/webp' ? '.webp' : '.jpg'
      cb(null, `${crypto.randomUUID()}${ext}`)
    },
  })
  const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!PHOTO_TYPES.has(file.mimetype)) {
        cb(new HttpError(400, 'Usa una imagen JPG, PNG o WebP', 'FORMATO'))
        return
      }
      cb(null, true)
    },
  })

  const app = express()
  app.use(cors())
  app.use(express.json({ limit: '1mb' }))
  app.use('/uploads', express.static(opts.uploadDir, { index: false, fallthrough: true }))

  app.get('/api/salud', (_req, res) => {
    res.json({ ok: true, servicio: 'noche', ahora: now().toISOString() })
  })

  app.get('/api/locales', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT id, name, district, address, lat, lng, blurb, ejemplo
         FROM venues ORDER BY sort_order ASC`,
      )
      .all() as Array<Record<string, unknown>>
    res.json({
      aviso: 'Los locales son ejemplos ficticios para esta demo. No son negocios reales.',
      radioMetros: CHECKIN_RADIUS_M,
      locales: rows.map((row) => ({
        id: row.id,
        name: row.name,
        district: row.district,
        address: row.address,
        lat: row.lat,
        lng: row.lng,
        blurb: row.blurb,
        ejemplo: true,
      })),
    })
  })

  app.post('/api/auth/registro', (req, res) => {
    const email = requireEmail(req.body?.email)
    const password = requirePassword(req.body?.password)
    const name = requireName(req.body?.name)
    const gender = requireGender(req.body?.gender)
    const bio = requireBio(req.body?.bio)
    const orientation = req.body?.orientation === undefined ? null : requireOrientation(req.body.orientation)
    const interestedIn = orientation ? attractedTo(gender, orientation) : requireInterests(req.body?.interestedIn)
    const chart = readChart(req.body ?? {}, now())
    const id = crypto.randomUUID()
    const createdAt = now().toISOString()
    try {
      db.prepare(
        `INSERT INTO users (
           id, email, password_hash, name, age, gender, bio, interested_in, created_at,
           birth_date, zodiac, zodiac_priority, zodiac_elements, zodiac_signs, orientation
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        email,
        hashPassword(password),
        name,
        chart.age,
        gender,
        bio,
        JSON.stringify(interestedIn),
        createdAt,
        chart.birthDate,
        chart.sign,
        chart.prioritize ? 1 : 0,
        JSON.stringify(chart.elements),
        JSON.stringify(chart.favorites),
        orientation,
      )
    } catch (error) {
      if (isUnique(error)) throw new HttpError(409, 'Ese correo ya está registrado', 'CORREO_USADO')
      throw error
    }
    res.status(201).json({ token: signToken(id), usuario: publicMe(db, id, now()) })
  })

  app.post('/api/auth/login', (req, res) => {
    const email = requireEmail(req.body?.email)
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined
    if (!row || !checkPassword(password, row.password_hash)) {
      throw new HttpError(401, 'Correo o contraseña incorrectos', 'CREDENCIALES')
    }
    res.json({ token: signToken(row.id), usuario: publicMe(db, row.id, now()) })
  })

  app.get('/api/me', auth(db), (req, res) => {
    res.json({ usuario: publicMe(db, (req as Authed).userId, now()) })
  })

  app.patch('/api/me', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const current = mustUser(db, userId)
    const name = req.body?.name === undefined ? current.name : requireName(req.body.name)
    const gender = req.body?.gender === undefined ? (current.gender as Gender) : requireGender(req.body.gender)
    const bio = req.body?.bio === undefined ? current.bio : requireBio(req.body.bio)
    const orientation =
      req.body?.orientation === undefined ? storedOrientation(current.orientation) : requireOrientation(req.body.orientation)
    const interestedIn = orientation
      ? attractedTo(gender, orientation)
      : req.body?.interestedIn === undefined
        ? parseInterests(current.interested_in)
        : requireInterests(req.body.interestedIn)
    const chart = readChart(req.body ?? {}, now(), { ...profileOf(current), age: current.age })
    db.prepare(
      `UPDATE users
       SET name = ?, age = ?, gender = ?, bio = ?, interested_in = ?,
           birth_date = ?, zodiac = ?, zodiac_priority = ?, zodiac_elements = ?, zodiac_signs = ?,
           orientation = ?
       WHERE id = ?`,
    ).run(
      name,
      chart.age,
      gender,
      bio,
      JSON.stringify(interestedIn),
      chart.birthDate,
      chart.sign,
      chart.prioritize ? 1 : 0,
      JSON.stringify(chart.elements),
      JSON.stringify(chart.favorites),
      orientation,
      userId,
    )
    res.json({ usuario: publicMe(db, userId, now()) })
  })

  app.post('/api/me/fotos', auth(db), (req, res, next) => {
    upload.single('foto')(req, res, (err: unknown) => {
      if (err) {
        next(err)
        return
      }
      try {
        const userId = (req as Authed).userId
        const count = photoCount(db, userId)
        if (count >= 6) throw new HttpError(400, 'Máximo 6 fotos', 'FOTOS')
        if (!req.file) throw new HttpError(400, 'Falta la foto', 'FOTO')
        const id = crypto.randomUUID()
        db.prepare('INSERT INTO photos (id, user_id, filename, position) VALUES (?, ?, ?, ?)').run(
          id,
          userId,
          req.file.filename,
          count,
        )
        res.status(201).json({ usuario: publicMe(db, userId, now()) })
      } catch (error) {
        next(error)
      }
    })
  })

  app.delete('/api/me/fotos/:id', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const photo = db.prepare('SELECT * FROM photos WHERE id = ? AND user_id = ?').get(req.params.id, userId) as
      | { filename: string }
      | undefined
    if (!photo) throw new HttpError(404, 'Foto no encontrada', 'FOTO')
    db.prepare('DELETE FROM photos WHERE id = ?').run(req.params.id)
    const safeName = photo.filename.replace(/\\/g, '/')
    if (!safeName.startsWith('seed/') && !safeName.includes('..')) {
      const filePath = path.join(opts.uploadDir, safeName)
      if (filePath.startsWith(opts.uploadDir) && fs.existsSync(filePath)) fs.unlinkSync(filePath)
    }
    const rest = db.prepare('SELECT id FROM photos WHERE user_id = ? ORDER BY position ASC').all(userId) as Array<{
      id: string
    }>
    const update = db.prepare('UPDATE photos SET position = ? WHERE id = ?')
    rest.forEach((row, index) => update.run(index, row.id))
    res.json({ usuario: publicMe(db, userId, now()) })
  })

  app.post('/api/checkin', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const venueId = typeof req.body?.venueId === 'string' ? req.body.venueId : ''
    const venue = db.prepare('SELECT * FROM venues WHERE id = ?').get(venueId) as VenueRow | undefined
    if (!venue) throw new HttpError(404, 'Local no encontrado', 'LOCAL')

    const hasLat = req.body?.latitude !== undefined && req.body?.latitude !== null
    const hasLng = req.body?.longitude !== undefined && req.body?.longitude !== null
    const manual = req.body?.manual === true
    let verified = 0

    if (hasLat || hasLng) {
      const lat = Number(req.body?.latitude)
      const lng = Number(req.body?.longitude)
      if (!isValidCoord(lat, lng)) throw new HttpError(400, 'Ubicación inválida', 'UBICACION')
      const meters = distanceMeters(lat, lng, venue.lat, venue.lng)
      if (meters > CHECKIN_RADIUS_M) {
        throw new HttpError(
          400,
          `Estás a ${Math.round(meters)} m de este local. Tienes que estar a menos de ${CHECKIN_RADIUS_M} m para un check-in verificado.`,
          'LEJOS',
          { metros: Math.round(meters), radioMetros: CHECKIN_RADIUS_M },
        )
      }
      verified = 1
    } else if (manual) {
      verified = 0
    } else {
      throw new HttpError(
        400,
        'Falta la ubicación. Si negaste el permiso, puedes entrar sin verificar.',
        'SIN_UBICACION',
      )
    }

    const createdAt = now()
    const expiresAt = nightExpiresAt(createdAt)
    const id = crypto.randomUUID()
    withTx(db, () => {
      db.prepare('DELETE FROM checkins WHERE user_id = ?').run(userId)
      db.prepare(
        `INSERT INTO checkins (id, user_id, venue_id, verified, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(id, userId, venue.id, verified, createdAt.toISOString(), expiresAt.toISOString())
    })

    res.status(201).json({ usuario: publicMe(db, userId, now()) })
  })

  app.delete('/api/checkin', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    db.prepare('DELETE FROM checkins WHERE user_id = ?').run(userId)
    res.json({ usuario: publicMe(db, userId, now()) })
  })

  app.get('/api/feed', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const me = mustUser(db, userId)
    const checkin = activeCheckin(db, userId, now())
    if (!checkin) {
      res.json({ local: null, gente: [] })
      return
    }
    const rows = db
      .prepare(
        `SELECT u.*, c.verified AS checkin_verified, c.expires_at, v.name AS venue_name, v.district
         FROM checkins c
         JOIN users u ON u.id = c.user_id
         JOIN venues v ON v.id = c.venue_id
         WHERE c.venue_id = ?
           AND c.expires_at > ?
           AND u.id != ?
           AND u.id NOT IN (SELECT to_user_id FROM swipes WHERE from_user_id = ?)
           AND u.id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ?)
           AND u.id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = ?)
           AND EXISTS (SELECT 1 FROM photos p WHERE p.user_id = u.id)
         ORDER BY c.created_at ASC`,
      )
      .all(checkin.venue_id, now().toISOString(), userId, userId, userId, userId) as FeedRow[]

    const mine = profileOf(me)
    const gente = rows
      .filter((row) => compatibleUsers(me, row))
      .map((row) => {
        const chart = profileOf(row)
        return {
          id: row.id,
          name: row.name,
          age: row.age,
          gender: row.gender,
          bio: row.bio,
          interestedIn: parseInterests(row.interested_in),
          photos: photosOf(db, row.id),
          verificado: row.checkin_verified === 1,
          local: row.venue_name,
          distrito: row.district,
          birthDate: chart.birthDate,
          zodiac: chart.sign,
          compatibilidad: compatibilityScore(mine, chart),
        }
      })
      .sort((a, b) => b.compatibilidad - a.compatibilidad || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))

    res.json({
      local: {
        id: checkin.venue_id,
        name: checkin.venue_name,
        district: checkin.district,
        verificado: checkin.verified === 1,
        expira: checkin.expires_at,
      },
      gente,
    })
  })

  app.post('/api/swipes', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const targetId = typeof req.body?.userId === 'string' ? req.body.userId : ''
    const action = req.body?.action === 'like' || req.body?.action === 'pass' ? req.body.action : null
    if (!action) throw new HttpError(400, 'Acción inválida', 'ACCION')
    if (targetId === userId) throw new HttpError(400, 'No puedes elegirte', 'PROPIO')

    const meCheckin = activeCheckin(db, userId, now())
    if (!meCheckin) throw new HttpError(400, 'Primero entra a un local', 'SIN_CHECKIN')
    const them = mustUser(db, targetId)
    const theirCheckin = activeCheckin(db, targetId, now())
    if (!theirCheckin || theirCheckin.venue_id !== meCheckin.venue_id) {
      throw new HttpError(400, 'Esa persona no está en tu local esta noche', 'OTRO_LOCAL')
    }
    if (isBlocked(db, userId, targetId)) throw new HttpError(403, 'No puedes ver a esta persona', 'BLOQUEO')
    if (photoCount(db, targetId) < 1) throw new HttpError(400, 'Ese perfil no tiene fotos', 'FOTOS')
    const me = mustUser(db, userId)
    if (!compatibleUsers(me, them)) throw new HttpError(403, 'No coinciden las orientaciones', 'ORIENTACION')

    const existing = db.prepare('SELECT id FROM swipes WHERE from_user_id = ? AND to_user_id = ?').get(userId, targetId)
    if (existing) throw new HttpError(409, 'Ya decidiste sobre este perfil', 'YA_DECIDISTE')

    let matchId: string | null = null
    withTx(db, () => {
      db.prepare(
        `INSERT INTO swipes (id, from_user_id, to_user_id, action, venue_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(crypto.randomUUID(), userId, targetId, action, meCheckin.venue_id, now().toISOString())
      if (action === 'like') {
        const back = db
          .prepare(`SELECT id FROM swipes WHERE from_user_id = ? AND to_user_id = ? AND action = 'like'`)
          .get(targetId, userId)
        if (back) {
          matchId = ensureMatch(db, userId, targetId, meCheckin.venue_id, now())
        }
      }
    })

    if (matchId) {
      const payload = matchDto(db, matchId, userId, now())
      emit(`user:${userId}`, 'match', payload)
      emit(`user:${targetId}`, 'match', matchDto(db, matchId, targetId, now()))
    }

    res.status(201).json({
      action,
      matchId,
      match: matchId ? matchDto(db, matchId, userId, now()) : null,
      usuarioObjetivo: { id: them.id, name: them.name },
    })
  })

  app.get('/api/matches', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    res.json({ matches: listMatches(db, userId, now()) })
  })

  app.get('/api/matches/:id', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const match = mustMatchMember(db, req.params.id, userId)
    if (isBlocked(db, match.user_lo, match.user_hi)) {
      throw new HttpError(403, 'Este chat está bloqueado', 'BLOQUEO')
    }
    res.json({
      match: matchDto(db, match.id, userId, now()),
      mensajes: listMessages(db, match.id),
    })
  })

  app.post('/api/matches/:id/mensajes', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const match = mustMatchMember(db, req.params.id, userId)
    if (isBlocked(db, match.user_lo, match.user_hi)) {
      throw new HttpError(403, 'No puedes escribir en este chat', 'BLOQUEO')
    }
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : ''
    if (body.length < 1 || body.length > 1000) {
      throw new HttpError(400, 'Escribe un mensaje de hasta 1000 caracteres', 'MENSAJE')
    }
    const count = messageCount(db, match.id)
    const open = isMatchOpen(match.created_at, count > 0, now())
    if (!open) {
      throw new HttpError(403, 'Este match expiró porque nadie escribió en 24 horas', 'MATCH_EXPIRADO')
    }
    const sender = mustUser(db, userId)
    const otherId = match.user_lo === userId ? match.user_hi : match.user_lo
    const other = mustUser(db, otherId)
    if (!canSendMessage(sender.gender as Gender, other.gender as Gender, count > 0)) {
      throw new HttpError(403, 'Esperando que la lobita escriba', 'MUJER_PRIMERO')
    }
    const id = crypto.randomUUID()
    const createdAt = now().toISOString()
    db.prepare('INSERT INTO messages (id, match_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)').run(
      id,
      match.id,
      userId,
      body,
      createdAt,
    )
    const message = { id, matchId: match.id, senderId: userId, body, createdAt }
    emit(`match:${match.id}`, 'mensaje', message)
    emit(`user:${otherId}`, 'mensaje', message)
    emit(`user:${userId}`, 'mensaje', message)
    res.status(201).json({ mensaje: message, match: matchDto(db, match.id, userId, now()) })
  })

  app.post('/api/bloqueos', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const targetId = typeof req.body?.userId === 'string' ? req.body.userId : ''
    if (!targetId || targetId === userId) throw new HttpError(400, 'Persona inválida', 'USUARIO')
    mustUser(db, targetId)
    db.prepare(
      `INSERT INTO blocks (id, blocker_id, blocked_id, created_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(blocker_id, blocked_id) DO NOTHING`,
    ).run(crypto.randomUUID(), userId, targetId, now().toISOString())
    res.status(201).json({ ok: true })
  })

  app.post('/api/reportes', auth(db), (req, res) => {
    const userId = (req as Authed).userId
    const targetId = typeof req.body?.userId === 'string' ? req.body.userId : ''
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : ''
    if (!targetId || targetId === userId) throw new HttpError(400, 'Persona inválida', 'USUARIO')
    if (reason.length < 3 || reason.length > 500) {
      throw new HttpError(400, 'Cuéntanos el motivo en una frase', 'MOTIVO')
    }
    mustUser(db, targetId)
    db.prepare('INSERT INTO reports (id, reporter_id, reported_id, reason, created_at) VALUES (?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      userId,
      targetId,
      reason,
      now().toISOString(),
    )
    res.status(201).json({ ok: true, mensaje: 'Recibimos tu reporte. Gracias por avisar.' })
  })

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message, code: error.code, ...error.extra })
      return
    }
    const multerError = error as { code?: string; message?: string }
    if (multerError?.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'La foto pesa más de 5 MB', code: 'PESO' })
      return
    }
    if (error instanceof Error && error.message === 'token') {
      res.status(401).json({ error: 'Sesión inválida', code: 'SESION' })
      return
    }
    console.error(error)
    res.status(500).json({ error: 'Error interno', code: 'INTERNO' })
  })

  return {
    app,
    db,
    close: () => db.close(),
  }
}

export function canAccessMatch(db: DB, userId: string, matchId: string): boolean {
  const match = db.prepare('SELECT user_lo, user_hi FROM matches WHERE id = ?').get(matchId) as
    | { user_lo: string; user_hi: string }
    | undefined
  if (!match) return false
  if (match.user_lo !== userId && match.user_hi !== userId) return false
  return !isBlocked(db, match.user_lo, match.user_hi)
}

function auth(db: DB) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.header('authorization') || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token) {
      next(new HttpError(401, 'Inicia sesión', 'SESION'))
      return
    }
    try {
      const userId = verifyToken(token)
      const row = db.prepare('SELECT id FROM users WHERE id = ?').get(userId)
      if (!row) {
        next(new HttpError(401, 'Sesión inválida', 'SESION'))
        return
      }
      ;(req as Authed).userId = userId
      next()
    } catch {
      next(new HttpError(401, 'Sesión inválida', 'SESION'))
    }
  }
}

type UserRow = {
  id: string
  email: string
  password_hash: string
  name: string
  age: number
  gender: string
  bio: string
  interested_in: string
  created_at: string
  birth_date?: string | null
  zodiac?: string | null
  zodiac_priority?: number | null
  zodiac_elements?: string | null
  zodiac_signs?: string | null
  orientation?: string | null
}

type VenueRow = {
  id: string
  name: string
  district: string
  lat: number
  lng: number
}

type CheckinRow = {
  id: string
  user_id: string
  venue_id: string
  verified: number
  created_at: string
  expires_at: string
  venue_name: string
  district: string
}

type FeedRow = UserRow & {
  checkin_verified: number
  expires_at: string
  venue_name: string
  district: string
}

type MatchRow = {
  id: string
  user_lo: string
  user_hi: string
  venue_id: string
  created_at: string
}

function mustUser(db: DB, id: string): UserRow {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined
  if (!row) throw new HttpError(404, 'Persona no encontrada', 'USUARIO')
  return row
}

function activeCheckin(db: DB, userId: string, at: Date): CheckinRow | undefined {
  return db
    .prepare(
      `SELECT c.*, v.name AS venue_name, v.district
       FROM checkins c JOIN venues v ON v.id = c.venue_id
       WHERE c.user_id = ? AND c.expires_at > ?
       ORDER BY c.created_at DESC LIMIT 1`,
    )
    .get(userId, at.toISOString()) as CheckinRow | undefined
}

function photosOf(db: DB, userId: string): Array<{ id: string; url: string }> {
  const rows = db.prepare('SELECT id, filename FROM photos WHERE user_id = ? ORDER BY position ASC').all(userId) as Array<{
    id: string
    filename: string
  }>
  return rows.map((row) => ({
    id: row.id,
    url: row.filename.startsWith('seed/') ? `/uploads/${row.filename}` : `/uploads/${row.filename}`,
  }))
}

function photoCount(db: DB, userId: string): number {
  const row = db.prepare('SELECT COUNT(*) AS n FROM photos WHERE user_id = ?').get(userId) as { n: number }
  return row.n
}

function publicMe(db: DB, userId: string, at: Date) {
  const user = mustUser(db, userId)
  const checkin = activeCheckin(db, userId, at)
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    age: user.age,
    gender: user.gender,
    bio: user.bio,
    interestedIn: parseInterests(user.interested_in),
    orientation: storedOrientation(user.orientation),
    birthDate: profileOf(user).birthDate,
    zodiac: profileOf(user).sign,
    zodiacPriority: profileOf(user).prioritize,
    zodiacElements: profileOf(user).elements,
    zodiacSigns: profileOf(user).favorites,
    photos: photosOf(db, user.id),
    checkin: checkin
      ? {
          venueId: checkin.venue_id,
          venueName: checkin.venue_name,
          district: checkin.district,
          verificado: checkin.verified === 1,
          etiqueta: checkin.verified === 1 ? 'Ubicación verificada' : 'Sin verificar',
          expira: checkin.expires_at,
          desde: checkin.created_at,
        }
      : null,
  }
}

function parseInterests(raw: string): Gender[] {
  const parsed = JSON.parse(raw) as unknown
  if (!Array.isArray(parsed)) return []
  return parsed.filter(isGender)
}

function isBlocked(db: DB, a: string, b: string): boolean {
  const row = db
    .prepare(
      `SELECT id FROM blocks
       WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)`,
    )
    .get(a, b, b, a)
  return Boolean(row)
}

function ensureMatch(db: DB, a: string, b: string, venueId: string, at: Date): string {
  const [userLo, userHi] = a < b ? [a, b] : [b, a]
  const existing = db.prepare('SELECT id FROM matches WHERE user_lo = ? AND user_hi = ?').get(userLo, userHi) as
    | { id: string }
    | undefined
  if (existing) return existing.id
  const id = crypto.randomUUID()
  db.prepare('INSERT INTO matches (id, user_lo, user_hi, venue_id, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    userLo,
    userHi,
    venueId,
    at.toISOString(),
  )
  return id
}

function mustMatchMember(db: DB, matchId: string, userId: string): MatchRow {
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId) as MatchRow | undefined
  if (!match || (match.user_lo !== userId && match.user_hi !== userId)) {
    throw new HttpError(404, 'Match no encontrado', 'MATCH')
  }
  return match
}

function messageCount(db: DB, matchId: string): number {
  const row = db.prepare('SELECT COUNT(*) AS n FROM messages WHERE match_id = ?').get(matchId) as { n: number }
  return row.n
}

function listMessages(db: DB, matchId: string) {
  const rows = db
    .prepare('SELECT id, match_id, sender_id, body, created_at FROM messages WHERE match_id = ? ORDER BY created_at ASC')
    .all(matchId) as Array<{ id: string; match_id: string; sender_id: string; body: string; created_at: string }>
  return rows.map((row) => ({
    id: row.id,
    matchId: row.match_id,
    senderId: row.sender_id,
    body: row.body,
    createdAt: row.created_at,
  }))
}

function matchDto(db: DB, matchId: string, viewerId: string, at: Date) {
  const match = mustMatchMember(db, matchId, viewerId)
  const otherId = match.user_lo === viewerId ? match.user_hi : match.user_lo
  const other = mustUser(db, otherId)
  const me = mustUser(db, viewerId)
  const count = messageCount(db, match.id)
  const hasMessages = count > 0
  const open = isMatchOpen(match.created_at, hasMessages, at)
  const venue = db.prepare('SELECT name, district FROM venues WHERE id = ?').get(match.venue_id) as
    | { name: string; district: string }
    | undefined
  const last = db
    .prepare('SELECT body, sender_id, created_at FROM messages WHERE match_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(match.id) as { body: string; sender_id: string; created_at: string } | undefined
  const youCan = open && canSendMessage(me.gender as Gender, other.gender as Gender, hasMessages)
  return {
    id: match.id,
    creado: match.created_at,
    expira: hasMessages ? null : new Date(new Date(match.created_at).getTime() + 24 * 60 * 60 * 1000).toISOString(),
    estado: open ? 'activo' : 'expirado',
    puedesEscribir: youCan,
    esperandoElla: open && waitingForHer(me.gender as Gender, other.gender as Gender, hasMessages),
    local: venue?.name ?? '',
    distrito: venue?.district ?? '',
    ultimo: last ? { body: last.body, senderId: last.sender_id, createdAt: last.created_at } : null,
    otraPersona: {
      id: other.id,
      name: other.name,
      age: other.age,
      gender: other.gender,
      bio: other.bio,
      photos: photosOf(db, other.id),
    },
  }
}

function listMatches(db: DB, userId: string, at: Date) {
  const rows = db
    .prepare('SELECT id FROM matches WHERE user_lo = ? OR user_hi = ? ORDER BY created_at DESC')
    .all(userId, userId) as Array<{ id: string }>
  return rows
    .filter((row) => {
      const match = db.prepare('SELECT user_lo, user_hi FROM matches WHERE id = ?').get(row.id) as {
        user_lo: string
        user_hi: string
      }
      return !isBlocked(db, match.user_lo, match.user_hi)
    })
    .map((row) => matchDto(db, row.id, userId, at))
}

function withTx(db: DB, fn: () => void) {
  db.exec('BEGIN IMMEDIATE')
  try {
    fn()
    db.exec('COMMIT')
  } catch (error) {
    try {
      db.exec('ROLLBACK')
    } catch {
      /* already closed */
    }
    throw error
  }
}

function isUnique(error: unknown): boolean {
  return error instanceof Error && /UNIQUE/i.test(error.message)
}

function requireEmail(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'Correo inválido', 'CORREO')
  const email = value.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    throw new HttpError(400, 'Correo inválido', 'CORREO')
  }
  return email
}

function requirePassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < 8 || value.length > 72) {
    throw new HttpError(400, 'La contraseña debe tener entre 8 y 72 caracteres', 'CLAVE')
  }
  return value
}

function requireName(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'Escribe tu nombre', 'NOMBRE')
  const name = value.trim().replace(/\s+/g, ' ')
  if (name.length < 2 || name.length > 40) throw new HttpError(400, 'El nombre debe tener entre 2 y 40 caracteres', 'NOMBRE')
  return name
}

function profileOf(row: UserRow): ZodiacProfile {
  return {
    sign: isSign(row.zodiac) ? row.zodiac : null,
    birthDate: typeof row.birth_date === 'string' ? row.birth_date : null,
    prioritize: row.zodiac_priority === 1,
    elements: parseList(row.zodiac_elements, isElement),
    favorites: parseList(row.zodiac_signs, isSign),
  }
}

function parseList<T extends string>(raw: string | null | undefined, guard: (value: unknown) => value is T): T[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return [...new Set(parsed.filter(guard))]
  } catch {
    return []
  }
}

function readChart(
  body: {
    age?: unknown
    birthDate?: unknown
    zodiac?: unknown
    zodiacPriority?: unknown
    zodiacElements?: unknown
    zodiacSigns?: unknown
  },
  today: Date,
  current?: ZodiacProfile & { age: number },
): ZodiacProfile & { age: number } {
  const birthProvided = body.birthDate !== undefined
  const birthDate = birthProvided
    ? body.birthDate === null || body.birthDate === ''
      ? null
      : requireBirth(body.birthDate)
    : (current?.birthDate ?? null)
  const signProvided = body.zodiac !== undefined && body.zodiac !== null && body.zodiac !== ''
  let sign = signProvided ? requireSign(body.zodiac) : (current?.sign ?? null)
  let age = current?.age
  if (birthDate) {
    age = ageOn(birthDate, today)
    if (!Number.isInteger(age) || age < 18 || age > 99) {
      throw new HttpError(400, 'Tienes que tener 18 años o más', 'EDAD')
    }
    if (!signProvided && (birthProvided || !sign)) sign = signFromDate(birthDate)
  } else if (body.age !== undefined) {
    age = requireAge(body.age)
    if (birthProvided) sign = null
  }
  if (age === undefined) age = requireAge(body.age)
  const prioritize =
    body.zodiacPriority === undefined ? (current ? current.prioritize : Boolean(birthDate)) : body.zodiacPriority === true
  const elements = body.zodiacElements === undefined ? (current?.elements ?? []) : requireElements(body.zodiacElements)
  const favorites = body.zodiacSigns === undefined ? (current?.favorites ?? []) : requireSigns(body.zodiacSigns)
  return { age, birthDate, sign, prioritize, elements, favorites }
}

function requireBirth(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'Fecha inválida', 'FECHA')
  const parsed = parseBirthDate(value)
  if (!parsed) throw new HttpError(400, 'Fecha inválida', 'FECHA')
  return parsed
}

function requireSign(value: unknown): Sign {
  if (!isSign(value)) throw new HttpError(400, 'Elige un signo', 'SIGNO')
  return value
}

function requireElements(value: unknown): Element[] {
  if (!Array.isArray(value)) throw new HttpError(400, 'Elige un elemento', 'ELEMENTO')
  const unique = [...new Set(value)]
  if (!unique.every(isElement)) throw new HttpError(400, 'Elige un elemento', 'ELEMENTO')
  return unique
}

function requireSigns(value: unknown): Sign[] {
  if (!Array.isArray(value)) throw new HttpError(400, 'Elige un signo', 'SIGNO')
  const unique = [...new Set(value)]
  if (!unique.every(isSign)) throw new HttpError(400, 'Elige un signo', 'SIGNO')
  return unique
}

function storedOrientation(value: string | null | undefined): Orientation | null {
  return isOrientation(value) ? value : null
}

function compatibleUsers(a: UserRow, b: UserRow): boolean {
  return mutuallyCompatible(
    { gender: a.gender as Gender, orientation: storedOrientation(a.orientation), interestedIn: parseInterests(a.interested_in) },
    { gender: b.gender as Gender, orientation: storedOrientation(b.orientation), interestedIn: parseInterests(b.interested_in) },
  )
}

function requireOrientation(value: unknown): Orientation {
  if (!isOrientation(value)) throw new HttpError(400, 'Elige una orientación', 'ORIENTACION')
  return value
}

function requireAge(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN
  if (!Number.isInteger(n) || n < 18 || n > 99) {
    throw new HttpError(400, 'Tienes que tener 18 años o más', 'EDAD')
  }
  return n
}

function requireGender(value: unknown): Gender {
  if (!isGender(value)) throw new HttpError(400, 'Elige lobita, lobito u otro', 'GENERO')
  return value
}

function requireBio(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'Escribe una bio corta', 'BIO')
  const bio = value.trim()
  if (bio.length < 1 || bio.length > 280) {
    throw new HttpError(400, 'La bio debe tener entre 1 y 280 caracteres', 'BIO')
  }
  return bio
}

function requireInterests(value: unknown): Gender[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new HttpError(400, 'Elige a quién te interesa conocer', 'INTERES')
  }
  const unique = [...new Set(value)]
  if (!unique.every(isGender)) throw new HttpError(400, 'El interés solo puede ser lobita, lobito u otro', 'INTERES')
  return unique
}
