import assert from 'node:assert/strict'
import test from 'node:test'
import request from 'supertest'
import { createApp } from '../src/server'
import { compatibilityScore, signFromDate, signScore, type ZodiacProfile } from '../src/zodiac'
import fs from 'fs'
import os from 'os'
import path from 'path'

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

function boot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noche-zodiac-'))
  return createApp({ dbPath: path.join(dir, 'test.sqlite'), uploadDir: path.join(dir, 'uploads') })
}

test('el signo sale de la fecha y la tabla de aspectos es fija', () => {
  assert.equal(signFromDate('1999-08-10'), 'leo')
  assert.equal(signFromDate('1995-04-02'), 'aries')
  assert.equal(signFromDate('1997-11-08'), 'scorpio')
  assert.equal(signFromDate('1998-02-02'), 'aquarius')
  assert.equal(signFromDate('2000-01-01'), 'capricorn')
  assert.equal(signFromDate('2000-12-25'), 'capricorn')
  assert.equal(signScore('leo', 'leo'), 94)
  assert.equal(signScore('leo', 'aries'), 86)
  assert.equal(signScore('leo', 'aquarius'), 78)
  assert.equal(signScore('leo', 'scorpio'), 46)
})

test('sin prioridad, un signo favorito puede adelantar a un trígono', () => {
  const viewer: ZodiacProfile = {
    sign: 'scorpio',
    birthDate: '1997-11-08',
    prioritize: false,
    elements: [],
    favorites: ['leo'],
  }
  const cancer: ZodiacProfile = { sign: 'cancer', birthDate: '1990-07-01', prioritize: false, elements: [], favorites: [] }
  const leo: ZodiacProfile = { sign: 'leo', birthDate: '1990-08-10', prioritize: false, elements: [], favorites: [] }
  assert.ok(compatibilityScore(viewer, leo) > compatibilityScore(viewer, cancer))

  const focused: ZodiacProfile = { ...viewer, prioritize: true, favorites: [] }
  assert.ok(compatibilityScore(focused, cancer) > compatibilityScore(focused, leo))
})

test('el feed ordena por compatibilidad y no mezcla locales', async () => {
  const { app, close } = boot()
  try {
    const viewer = await request(app)
      .post('/api/auth/registro')
      .send({
        email: 'leo@test.pe',
        password: 'noche1234',
        name: 'Leona',
        birthDate: '1999-08-10',
        gender: 'mujer',
        bio: 'Leo de prueba.',
        interestedIn: ['hombre'],
      })
    assert.equal(viewer.status, 201, JSON.stringify(viewer.body))
    assert.equal(viewer.body.usuario.zodiac, 'leo')
    assert.equal(viewer.body.usuario.zodiacPriority, true)
    assert.ok(viewer.body.usuario.age >= 18)

    const people = [
      { email: 'mateo@test.pe', name: 'Mateo', birthDate: '1997-11-08', sign: 'scorpio' },
      { email: 'diego@test.pe', name: 'Diego', birthDate: '1995-04-02', sign: 'aries' },
      { email: 'alonso@test.pe', name: 'Alonso', birthDate: '1998-02-02', sign: 'aquarius' },
      { email: 'fuera@test.pe', name: 'Luis', birthDate: '1993-04-02', sign: 'aries' },
    ]
    const ids = new Map<string, string>()
    for (const person of people) {
      const res = await request(app)
        .post('/api/auth/registro')
        .send({
          email: person.email,
          password: 'noche1234',
          name: person.name,
          birthDate: person.birthDate,
          zodiac: person.sign,
          gender: 'hombre',
          bio: 'Hombre de prueba.',
          interestedIn: ['mujer'],
        })
      assert.equal(res.status, 201, JSON.stringify(res.body))
      assert.equal(res.body.usuario.zodiac, person.sign)
      ids.set(person.email, res.body.usuario.id)
      const photo = await request(app)
        .post('/api/me/fotos')
        .set('Authorization', `Bearer ${res.body.token}`)
        .attach('foto', TINY_PNG, { filename: 'p.png', contentType: 'image/png' })
      assert.equal(photo.status, 201)
      const venue = person.email === 'fuera@test.pe' ? 'azotea-miraflores' : 'bruma-barranco'
      const inside = await request(app)
        .post('/api/checkin')
        .set('Authorization', `Bearer ${res.body.token}`)
        .send({ venueId: venue, manual: true })
      assert.equal(inside.status, 201)
    }

    const mine = await request(app)
      .post('/api/me/fotos')
      .set('Authorization', `Bearer ${viewer.body.token}`)
      .attach('foto', TINY_PNG, { filename: 'p.png', contentType: 'image/png' })
    assert.equal(mine.status, 201)
    assert.equal(
      (await request(app).post('/api/checkin').set('Authorization', `Bearer ${viewer.body.token}`).send({
        venueId: 'bruma-barranco',
        manual: true,
      })).status,
      201,
    )

    const feed = await request(app).get('/api/feed').set('Authorization', `Bearer ${viewer.body.token}`)
    assert.equal(feed.status, 200)
    const names = (feed.body.gente as Array<{ name: string; compatibilidad: number; zodiac: string }>).map(
      (person) => `${person.name}:${person.zodiac}:${person.compatibilidad}`,
    )
    assert.deepEqual(
      (feed.body.gente as Array<{ id: string }>).map((person) => person.id),
      [ids.get('diego@test.pe'), ids.get('alonso@test.pe'), ids.get('mateo@test.pe')],
    )
    const scores = (feed.body.gente as Array<{ compatibilidad: number }>).map((person) => person.compatibilidad)
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a))
    assert.ok(scores[0] > scores[1] && scores[1] > scores[2])
    assert.equal(names[0].startsWith('Diego:aries:'), true)

    const child = await request(app).post('/api/auth/registro').send({
      email: 'menor@test.pe',
      password: 'noche1234',
      name: 'Menor',
      birthDate: '2015-08-10',
      gender: 'mujer',
      bio: 'No entra.',
      interestedIn: ['hombre'],
    })
    assert.equal(child.status, 400)
    assert.equal(child.body.code, 'EDAD')
  } finally {
    close()
  }
})
