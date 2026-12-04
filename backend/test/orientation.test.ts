import assert from 'node:assert/strict'
import fs from 'fs'
import os from 'os'
import path from 'path'
import test from 'node:test'
import request from 'supertest'
import { attractedTo, mutuallyCompatible } from '../src/orientation'
import { createApp } from '../src/server'

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

function boot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noche-orient-'))
  return createApp({ dbPath: path.join(dir, 'test.sqlite'), uploadDir: path.join(dir, 'uploads') })
}

test('la orientación define a quién se ve, en los dos sentidos', () => {
  assert.deepEqual(attractedTo('hombre', 'gay'), ['hombre'])
  assert.deepEqual(attractedTo('mujer', 'lesbiana'), ['mujer'])
  assert.deepEqual(attractedTo('hombre', 'heterosexual'), ['mujer'])
  assert.deepEqual(attractedTo('mujer', 'heterosexual'), ['hombre'])
  assert.deepEqual(attractedTo('otro', 'heterosexual'), ['hombre', 'mujer'])
  assert.deepEqual(attractedTo('otro', 'bisexual'), ['hombre', 'mujer', 'otro'])

  const person = (gender: 'mujer' | 'hombre' | 'otro', orientation: 'gay' | 'lesbiana' | 'bisexual' | 'heterosexual') => ({
    gender,
    orientation,
    interestedIn: attractedTo(gender, orientation),
  })
  assert.equal(mutuallyCompatible(person('hombre', 'gay'), person('hombre', 'gay')), true)
  assert.equal(mutuallyCompatible(person('hombre', 'gay'), person('hombre', 'bisexual')), true)
  assert.equal(mutuallyCompatible(person('hombre', 'gay'), person('hombre', 'heterosexual')), false)
  assert.equal(mutuallyCompatible(person('hombre', 'gay'), person('mujer', 'heterosexual')), false)
  assert.equal(mutuallyCompatible(person('mujer', 'lesbiana'), person('mujer', 'bisexual')), true)
  assert.equal(mutuallyCompatible(person('mujer', 'lesbiana'), person('mujer', 'heterosexual')), false)
  assert.equal(mutuallyCompatible(person('hombre', 'heterosexual'), person('mujer', 'heterosexual')), true)
  assert.equal(mutuallyCompatible(person('hombre', 'heterosexual'), person('mujer', 'bisexual')), true)
  assert.equal(mutuallyCompatible(person('hombre', 'heterosexual'), person('mujer', 'lesbiana')), false)
  assert.equal(mutuallyCompatible(person('mujer', 'bisexual'), person('hombre', 'gay')), false)
  assert.equal(mutuallyCompatible(person('otro', 'bisexual'), person('hombre', 'bisexual')), true)
  assert.equal(mutuallyCompatible(person('otro', 'bisexual'), person('hombre', 'heterosexual')), false)
  assert.equal(mutuallyCompatible(person('otro', 'gay'), person('hombre', 'gay')), false)
  assert.equal(mutuallyCompatible(person('otro', 'gay'), person('hombre', 'bisexual')), true)
  assert.equal(mutuallyCompatible(person('otro', 'heterosexual'), person('mujer', 'bisexual')), true)
  assert.equal(mutuallyCompatible(person('otro', 'heterosexual'), person('mujer', 'heterosexual')), false)
})

test('el feed filtra por orientación y después ordena por signo', async () => {
  const { app, close } = boot()
  try {
    async function join(input: {
      email: string
      name: string
      gender: 'mujer' | 'hombre' | 'otro'
      orientation: 'gay' | 'lesbiana' | 'bisexual' | 'heterosexual'
      birthDate?: string
      venue?: string
    }) {
      const res = await request(app)
        .post('/api/auth/registro')
        .send({
          email: input.email,
          password: 'noche1234',
          name: input.name,
          birthDate: input.birthDate ?? '1995-01-15',
          gender: input.gender,
          orientation: input.orientation,
          bio: 'Perfil de prueba.',
          interestedIn: ['otro'],
        })
      assert.equal(res.status, 201, JSON.stringify(res.body))
      assert.equal(res.body.usuario.orientation, input.orientation)
      const photo = await request(app)
        .post('/api/me/fotos')
        .set('Authorization', `Bearer ${res.body.token}`)
        .attach('foto', TINY_PNG, { filename: 'p.png', contentType: 'image/png' })
      assert.equal(photo.status, 201)
      const inside = await request(app)
        .post('/api/checkin')
        .set('Authorization', `Bearer ${res.body.token}`)
        .send({ venueId: input.venue ?? 'bruma-barranco', manual: true })
      assert.equal(inside.status, 201)
      return { token: res.body.token as string, id: res.body.usuario.id as string }
    }

    const lucia = await join({ email: 'lucia@test.pe', name: 'Lucía', gender: 'mujer', orientation: 'heterosexual', birthDate: '1999-08-10' })
    const mateo = await join({ email: 'mateo@test.pe', name: 'Mateo', gender: 'hombre', orientation: 'heterosexual', birthDate: '1997-11-08' })
    const gay = await join({ email: 'gay@test.pe', name: 'Gael', gender: 'hombre', orientation: 'gay', birthDate: '1996-04-02' })
    const biMan = await join({ email: 'biman@test.pe', name: 'Bruno', gender: 'hombre', orientation: 'bisexual', birthDate: '1994-02-02' })
    const lesbian = await join({ email: 'lesb@test.pe', name: 'Lara', gender: 'mujer', orientation: 'lesbiana' })
    const biWoman = await join({ email: 'biw@test.pe', name: 'Bianca', gender: 'mujer', orientation: 'bisexual', birthDate: '1998-04-04' })
    await join({ email: 'fuera@test.pe', name: 'Luis', gender: 'hombre', orientation: 'heterosexual', venue: 'azotea-miraflores' })

    const luciaFeed = await request(app).get('/api/feed').set('Authorization', `Bearer ${lucia.token}`)
    assert.deepEqual(
      (luciaFeed.body.gente as Array<{ name: string }>).map((person) => person.name),
      ['Bruno', 'Mateo'],
    )

    const gayFeed = await request(app).get('/api/feed').set('Authorization', `Bearer ${gay.token}`)
    assert.deepEqual(
      (gayFeed.body.gente as Array<{ name: string }>).map((person) => person.name),
      ['Bruno'],
    )

    const lesbianFeed = await request(app).get('/api/feed').set('Authorization', `Bearer ${lesbian.token}`)
    assert.deepEqual(
      (lesbianFeed.body.gente as Array<{ name: string }>).map((person) => person.name),
      ['Bianca'],
    )

    const biFeed = await request(app).get('/api/feed').set('Authorization', `Bearer ${biWoman.token}`)
    const biNames = (biFeed.body.gente as Array<{ name: string }>).map((person) => person.name)
    assert.equal(biNames.includes('Mateo'), true)
    assert.equal(biNames.includes('Lara'), true)
    assert.equal(biNames.includes('Gael'), false)

    const ordered = (luciaFeed.body.gente as Array<{ name: string; compatibilidad: number }>).map(
      (person) => person.compatibilidad,
    )
    assert.deepEqual(ordered, [...ordered].sort((a, b) => b - a))
    assert.equal((luciaFeed.body.gente as Array<{ name: string }>)[0].name, 'Bruno')

    const blocked = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${lucia.token}`)
      .send({ userId: gay.id, action: 'like' })
    assert.equal(blocked.status, 403)
    assert.equal(blocked.body.code, 'ORIENTACION')

    const allowed = await request(app)
      .post('/api/swipes')
      .set('Authorization', `Bearer ${lucia.token}`)
      .send({ userId: mateo.id, action: 'like' })
    assert.equal(allowed.status, 201)
  } finally {
    close()
  }
})
