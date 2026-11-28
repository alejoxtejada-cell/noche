import assert from 'node:assert/strict'
import fs from 'fs'
import os from 'os'
import path from 'path'
import test from 'node:test'
import request from 'supertest'
import { distanceMeters } from '../src/geo'
import { canSendMessage } from '../src/rules'
import { createApp } from '../src/server'
import { limaWallClock, nightExpiresAt } from '../src/time'

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

type Clock = { current: Date }

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'noche-'))
}

function boot(clock?: Clock) {
  const dir = tempDir()
  const ctx = createApp({
    dbPath: path.join(dir, 'test.sqlite'),
    uploadDir: path.join(dir, 'uploads'),
    now: clock ? () => clock.current : undefined,
  })
  return { dir, ...ctx }
}

async function registro(
  app: ReturnType<typeof boot>['app'],
  input: {
    email: string
    gender: 'mujer' | 'hombre' | 'otro'
    interestedIn: Array<'mujer' | 'hombre' | 'otro'>
    age?: number
    name?: string
  },
) {
  const res = await request(app).post('/api/auth/registro').send({
    email: input.email,
    password: 'noche1234',
    name: input.name ?? 'Persona Demo',
    age: input.age ?? 24,
    gender: input.gender,
    bio: 'Bio corta de prueba para la noche.',
    interestedIn: input.interestedIn,
  })
  assert.equal(res.status, 201, JSON.stringify(res.body))
  return { token: res.body.token as string, id: res.body.usuario.id as string, usuario: res.body.usuario }
}

async function foto(app: ReturnType<typeof boot>['app'], token: string) {
  const res = await request(app)
    .post('/api/me/fotos')
    .set('Authorization', `Bearer ${token}`)
    .attach('foto', TINY_PNG, { filename: 'p.png', contentType: 'image/png' })
  assert.equal(res.status, 201, JSON.stringify(res.body))
}

async function checkin(
  app: ReturnType<typeof boot>['app'],
  token: string,
  venueId: string,
  extra: Record<string, unknown> = { manual: true },
) {
  const res = await request(app)
    .post('/api/checkin')
    .set('Authorization', `Bearer ${token}`)
    .send({ venueId, ...extra })
  return res
}

async function feedIds(app: ReturnType<typeof boot>['app'], token: string) {
  const res = await request(app).get('/api/feed').set('Authorization', `Bearer ${token}`)
  assert.equal(res.status, 200, JSON.stringify(res.body))
  return (res.body.gente as Array<{ id: string }>).map((person) => person.id)
}

test('la noche cierra a las 06:00 America/Lima', () => {
  const evening = new Date('2026-11-29T03:30:00.000Z')
  assert.equal(limaWallClock(evening).hour, 22)
  assert.equal(nightExpiresAt(evening).toISOString(), '2026-11-29T11:00:00.000Z')

  const madrugada = new Date('2026-11-29T07:15:00.000Z')
  assert.equal(limaWallClock(madrugada).hour, 2)
  assert.equal(nightExpiresAt(madrugada).toISOString(), '2026-11-29T11:00:00.000Z')

  const six = new Date('2026-11-29T11:00:00.000Z')
  assert.equal(limaWallClock(six).hour, 6)
  assert.equal(nightExpiresAt(six).toISOString(), '2026-11-30T11:00:00.000Z')
})

test('el check-in sale del feed al llegar las 06:00', async () => {
  const clock: Clock = { current: new Date('2026-11-29T03:30:00.000Z') }
  const { app, close } = boot(clock)
  try {
    const lucia = await registro(app, { email: 'lucia@test.pe', gender: 'mujer', interestedIn: ['hombre'] })
    const mateo = await registro(app, { email: 'mateo@test.pe', gender: 'hombre', interestedIn: ['mujer'] })
    await foto(app, lucia.token)
    await foto(app, mateo.token)
    assert.equal((await checkin(app, lucia.token, 'bruma-barranco')).status, 201)
    assert.equal((await checkin(app, mateo.token, 'bruma-barranco')).status, 201)

    assert.deepEqual(await feedIds(app, lucia.token), [mateo.id])

    clock.current = new Date('2026-11-29T10:59:00.000Z')
    assert.deepEqual(await feedIds(app, lucia.token), [mateo.id])

    clock.current = new Date('2026-11-29T11:00:00.000Z')
    assert.deepEqual(await feedIds(app, lucia.token), [])
    const me = await request(app).get('/api/me').set('Authorization', `Bearer ${lucia.token}`)
    assert.equal(me.body.usuario.checkin, null)
  } finally {
    close()
  }
})

test('el feed solo muestra el mismo local, sin uno mismo, y respeta el interés', async () => {
  const { app, close } = boot()
  try {
    const lucia = await registro(app, { email: 'lucia@test.pe', gender: 'mujer', interestedIn: ['hombre'], name: 'Lucía' })
    const mateo = await registro(app, { email: 'mateo@test.pe', gender: 'hombre', interestedIn: ['mujer'], name: 'Mateo' })
    const andrea = await registro(app, { email: 'andrea@test.pe', gender: 'mujer', interestedIn: ['hombre'], name: 'Andrea' })
    const luis = await registro(app, { email: 'luis@test.pe', gender: 'hombre', interestedIn: ['mujer'], name: 'Luis' })
    for (const person of [lucia, mateo, andrea, luis]) await foto(app, person.token)

    assert.equal((await checkin(app, lucia.token, 'bruma-barranco')).status, 201)
    assert.equal((await checkin(app, mateo.token, 'bruma-barranco')).status, 201)
    assert.equal((await checkin(app, andrea.token, 'azotea-miraflores')).status, 201)
    assert.equal((await checkin(app, luis.token, 'azotea-miraflores')).status, 201)

    const enBruma = await feedIds(app, lucia.token)
    assert.deepEqual(enBruma, [mateo.id])
    assert.ok(!enBruma.includes(lucia.id))
    assert.ok(!enBruma.includes(andrea.id))
    assert.ok(!enBruma.includes(luis.id))

    const enMiraflores = await feedIds(app, luis.token)
    assert.deepEqual(enMiraflores, [andrea.id])

    const passed = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${lucia.token}`)
      .send({ userId: mateo.id, action: 'pass' })
    assert.equal(passed.status, 201)
    assert.deepEqual(await feedIds(app, lucia.token), [])
  } finally {
    close()
  }
})

test('like mutuo crea match; la mujer escribe primero y el hombre no puede', async () => {
  const { app, close } = boot()
  try {
    const lucia = await registro(app, { email: 'lucia@test.pe', gender: 'mujer', interestedIn: ['hombre'] })
    const mateo = await registro(app, { email: 'mateo@test.pe', gender: 'hombre', interestedIn: ['mujer'] })
    await foto(app, lucia.token)
    await foto(app, mateo.token)
    await checkin(app, lucia.token, 'bruma-barranco')
    await checkin(app, mateo.token, 'bruma-barranco')

    const likeHer = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${mateo.token}`)
      .send({ userId: lucia.id, action: 'like' })
    assert.equal(likeHer.status, 201)
    assert.equal(likeHer.body.matchId, null)
    assert.deepEqual(await feedIds(app, mateo.token), [])

    const likeHim = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${lucia.token}`)
      .send({ userId: mateo.id, action: 'like' })
    assert.equal(likeHim.status, 201)
    assert.ok(likeHim.body.matchId)
    const matchId = likeHim.body.matchId as string

    const asMateo = await request(app).get(`/api/matches/${matchId}`).set('Authorization', `Bearer ${mateo.token}`)
    assert.equal(asMateo.body.match.esperandoElla, true)
    assert.equal(asMateo.body.match.puedesEscribir, false)

    const blocked = await request(app)
      .post(`/api/matches/${matchId}/mensajes`)
      .set('Authorization', `Bearer ${mateo.token}`)
      .send({ body: 'Hola, qué tal?' })
    assert.equal(blocked.status, 403)
    assert.equal(blocked.body.code, 'MUJER_PRIMERO')
    assert.equal(blocked.body.error, 'Esperando que la lobita escriba')

    const stillEmpty = await request(app).get(`/api/matches/${matchId}`).set('Authorization', `Bearer ${lucia.token}`)
    assert.equal(stillEmpty.body.mensajes.length, 0)

    const opened = await request(app)
      .post(`/api/matches/${matchId}/mensajes`)
      .set('Authorization', `Bearer ${lucia.token}`)
      .send({ body: 'Hola. Estoy junto a la barra.' })
    assert.equal(opened.status, 201)

    const reply = await request(app)
      .post(`/api/matches/${matchId}/mensajes`)
      .set('Authorization', `Bearer ${mateo.token}`)
      .send({ body: 'Ya te vi.' })
    assert.equal(reply.status, 201)
    assert.equal(reply.body.match.esperandoElla, false)
    assert.equal(reply.body.match.puedesEscribir, true)
  } finally {
    close()
  }
})

test('sin una mujer, cualquiera escribe primero; dos mujeres también', async () => {
  assert.equal(canSendMessage('otro', 'otro', false), true)
  assert.equal(canSendMessage('hombre', 'mujer', false), false)
  assert.equal(canSendMessage('mujer', 'mujer', false), true)
  assert.equal(canSendMessage('hombre', 'otro', false), true)

  const { app, close } = boot()
  try {
    const sofia = await registro(app, { email: 'sofia@test.pe', gender: 'otro', interestedIn: ['otro'], name: 'Sofía' })
    const kenji = await registro(app, { email: 'kenji@test.pe', gender: 'otro', interestedIn: ['otro'], name: 'Kenji' })
    await foto(app, sofia.token)
    await foto(app, kenji.token)
    await checkin(app, sofia.token, 'sala-lince')
    await checkin(app, kenji.token, 'sala-lince')
    await request(app).post('/api/swipes').set('Authorization', `Bearer ${sofia.token}`).send({ userId: kenji.id, action: 'like' })
    const matched = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${kenji.token}`)
      .send({ userId: sofia.id, action: 'like' })
    assert.equal(matched.status, 201)
    const first = await request(app)
      .post(`/api/matches/${matched.body.matchId}/mensajes`)
      .set('Authorization', `Bearer ${kenji.token}`)
      .send({ body: 'Ese tema está buenísimo.' })
    assert.equal(first.status, 201)

    const a = await registro(app, { email: 'a@test.pe', gender: 'mujer', interestedIn: ['mujer'], name: 'Ana' })
    const b = await registro(app, { email: 'b@test.pe', gender: 'mujer', interestedIn: ['mujer'], name: 'Bea' })
    await foto(app, a.token)
    await foto(app, b.token)
    await checkin(app, a.token, 'bodega-lince')
    await checkin(app, b.token, 'bodega-lince')
    await request(app).post('/api/swipes').set('Authorization', `Bearer ${a.token}`).send({ userId: b.id, action: 'like' })
    const both = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${b.token}`)
      .send({ userId: a.id, action: 'like' })
    const womanOpens = await request(app)
      .post(`/api/matches/${both.body.matchId}/mensajes`)
      .set('Authorization', `Bearer ${b.token}`)
      .send({ body: 'Hola.' })
    assert.equal(womanOpens.status, 201)
  } finally {
    close()
  }
})

test('un match sin mensajes expira a las 24 horas; con mensajes, no', async () => {
  const clock: Clock = { current: new Date('2026-11-28T20:00:00.000Z') }
  const { app, close } = boot(clock)
  try {
    const lucia = await registro(app, { email: 'lucia@test.pe', gender: 'mujer', interestedIn: ['hombre'] })
    const mateo = await registro(app, { email: 'mateo@test.pe', gender: 'hombre', interestedIn: ['mujer'] })
    const otra = await registro(app, { email: 'otra@test.pe', gender: 'mujer', interestedIn: ['hombre'], name: 'Otra' })
    const otro = await registro(app, { email: 'otro@test.pe', gender: 'hombre', interestedIn: ['mujer'], name: 'Otro' })
    for (const person of [lucia, mateo, otra, otro]) await foto(app, person.token)
    for (const person of [lucia, mateo, otra, otro]) {
      assert.equal((await checkin(app, person.token, 'bruma-barranco')).status, 201)
    }

    await request(app).post('/api/swipes').set('Authorization', `Bearer ${lucia.token}`).send({ userId: mateo.id, action: 'like' })
    const silent = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${mateo.token}`)
      .send({ userId: lucia.id, action: 'like' })
    await request(app).post('/api/swipes').set('Authorization', `Bearer ${otra.token}`).send({ userId: otro.id, action: 'like' })
    const talking = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${otro.token}`)
      .send({ userId: otra.id, action: 'like' })
    await request(app)
      .post(`/api/matches/${talking.body.matchId}/mensajes`)
      .set('Authorization', `Bearer ${otra.token}`)
      .send({ body: 'Hola.' })

    clock.current = new Date(clock.current.getTime() + 24 * 60 * 60 * 1000 + 1000)

    const expired = await request(app)
      .post(`/api/matches/${silent.body.matchId}/mensajes`)
      .set('Authorization', `Bearer ${lucia.token}`)
      .send({ body: '¿Sigues ahí?' })
    assert.equal(expired.status, 403)
    assert.equal(expired.body.code, 'MATCH_EXPIRADO')

    const alive = await request(app)
      .post(`/api/matches/${talking.body.matchId}/mensajes`)
      .set('Authorization', `Bearer ${otro.token}`)
      .send({ body: 'Sigo.' })
    assert.equal(alive.status, 201)

    const list = await request(app).get('/api/matches').set('Authorization', `Bearer ${lucia.token}`)
    const silentRow = (list.body.matches as Array<{ id: string; estado: string }>).find((row) => row.id === silent.body.matchId)
    assert.equal(silentRow?.estado, 'expirado')
  } finally {
    close()
  }
})

test('la ubicación exacta no se guarda ni se muestra; lejos rechaza; sin permiso queda sin verificar', async () => {
  const dir = tempDir()
  const dbPath = path.join(dir, 'test.sqlite')
  const ctx = createApp({ dbPath, uploadDir: path.join(dir, 'uploads') })
  const { app } = ctx
  try {
  const tooYoung = await request(app).post('/api/auth/registro').send({
    email: 'menor@test.pe',
    password: 'noche1234',
    name: 'Menor',
    age: 17,
    gender: 'mujer',
    bio: 'No debería pasar.',
    interestedIn: ['hombre'],
  })
  assert.equal(tooYoung.status, 400)
  assert.equal(tooYoung.body.code, 'EDAD')

  const lucia = await registro(app, { email: 'lucia@test.pe', gender: 'mujer', interestedIn: ['hombre'] })
  const secretLat = -12.14844234
  const near = await checkin(app, lucia.token, 'bruma-barranco', { latitude: secretLat, longitude: -77.0219 })
  assert.equal(near.status, 201, JSON.stringify(near.body))
  assert.equal(near.body.usuario.checkin.verificado, true)
  assert.equal(near.body.usuario.checkin.etiqueta, 'Ubicación verificada')

  const me = await request(app).get('/api/me').set('Authorization', `Bearer ${lucia.token}`)
  assert.equal(JSON.stringify(me.body).includes('14844234'), false)
  const feed = await request(app).get('/api/feed').set('Authorization', `Bearer ${lucia.token}`)
  assert.equal(JSON.stringify(feed.body).includes('14844234'), false)

  const columns = ctx.db.prepare('PRAGMA table_info(checkins)').all() as Array<{ name: string }>
  assert.equal(
    columns.some((column) => /lat|lng|lon|coord/i.test(column.name)),
    false,
  )
  const stored = JSON.stringify(ctx.db.prepare('SELECT * FROM checkins').all())
  assert.equal(stored.includes('14844234'), false)
  const userCols = ctx.db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>
  assert.equal(
    userCols.some((column) => /lat|lng|lon|coord/i.test(column.name)),
    false,
  )

  const far = await checkin(app, lucia.token, 'bruma-barranco', { latitude: -12.11, longitude: -77.0219, manual: true })
  assert.equal(far.status, 400)
  assert.equal(far.body.code, 'LEJOS')
  assert.equal(JSON.stringify(far.body).includes('-12.11'), false)

  const mateo = await registro(app, { email: 'mateo@test.pe', gender: 'hombre', interestedIn: ['mujer'] })
  const manual = await checkin(app, mateo.token, 'bruma-barranco', { manual: true })
  assert.equal(manual.status, 201)
  assert.equal(manual.body.usuario.checkin.verificado, false)
  assert.equal(manual.body.usuario.checkin.etiqueta, 'Sin verificar')

  const meters = distanceMeters(-12.1497, -77.0219, -12.1497 + 140 / 111320, -77.0219)
  assert.ok(meters < 150)
  assert.ok(distanceMeters(-12.1497, -77.0219, -12.1497 + 400 / 111320, -77.0219) > 150)
  } finally {
    ctx.close()
  }
})
