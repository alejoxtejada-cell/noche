import 'dotenv/config'
import path from 'path'
import crypto from 'crypto'
import { hashPassword } from './auth'
import { openDatabase } from './db'
import { nightExpiresAt } from './time'
import { attractedTo, type Orientation } from './orientation'
import { ageOn, signFromDate, type Sign } from './zodiac'
import type { Gender } from './rules'

const PASSWORD = 'noche1234'

type DemoUser = {
  email: string
  name: string
  birthDate: string
  gender: Gender
  orientation: Orientation
  bio: string
  photos: string[]
  venueId: string
  sign?: Sign
}

const USERS: DemoUser[] = [
  {
    email: 'lucia@noche.demo',
    name: 'Lucía Vega',
    birthDate: '1999-08-10',
    gender: 'mujer',
    bio: 'Barranco de noche, ceviche tarde y gente que sabe irse a tiempo.',
    orientation: 'heterosexual',
    photos: ['seed/lucia.jpg', 'seed/lucia-2.jpg'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'mateo@noche.demo',
    name: 'Mateo Ríos',
    birthDate: '1997-11-08',
    gender: 'hombre',
    bio: 'Arquitecto. Si hay buena música me quedo. Si hay cola, me voy.',
    orientation: 'heterosexual',
    photos: ['seed/mateo.jpg', 'seed/mateo-2.jpg'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'camila@noche.demo',
    name: 'Camila Paredes',
    birthDate: '2000-04-08',
    gender: 'mujer',
    bio: 'Diseño y bares chicos. Hoy salí sin plan.',
    orientation: 'heterosexual',
    photos: ['seed/camila.jpg'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'diego@noche.demo',
    name: 'Diego Salazar',
    birthDate: '1995-04-02',
    gender: 'hombre',
    bio: 'Cocino los domingos. Entre semana, un trago y conversación corta.',
    orientation: 'heterosexual',
    photos: ['seed/diego.jpg'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'renata@noche.demo',
    name: 'Renata Quispe',
    birthDate: '2002-05-18',
    gender: 'mujer',
    bio: 'Bailo mal y aun así salgo. Cuéntame algo que no esté en tu bio.',
    orientation: 'heterosexual',
    photos: ['seed/renata.jpg'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'alonso@noche.demo',
    name: 'Alonso Benavides',
    birthDate: '1998-02-02',
    gender: 'hombre',
    bio: 'Vivo cerca. Si el local está lleno, mejor todavía.',
    orientation: 'heterosexual',
    photos: ['seed/alonso.jpg'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'sofia@noche.demo',
    name: 'Sofía Palacios',
    birthDate: '1999-09-10',
    gender: 'otro',
    bio: 'Vinilos, fotos y planes que no sean un brunch.',
    orientation: 'bisexual',
    photos: ['seed/sofia.jpg'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'kenji@noche.demo',
    name: 'Kenji Mori',
    birthDate: '2000-02-15',
    gender: 'otro',
    bio: 'Mitad estudio, mitad pista. Hoy toca pista.',
    orientation: 'bisexual',
    photos: ['seed/kenji.jpg'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'andrea@noche.demo',
    name: 'Andrea Castro',
    birthDate: '1996-11-28',
    gender: 'mujer',
    bio: 'Miraflores, pero solo si hay mesa.',
    orientation: 'heterosexual',
    photos: ['seed/andrea.jpg'],
    venueId: 'azotea-miraflores',
  },
  {
    email: 'luis@noche.demo',
    name: 'Luis Fernández',
    birthDate: '1993-05-20',
    gender: 'hombre',
    bio: 'Una copa, cero drama.',
    orientation: 'heterosexual',
    photos: ['seed/luis.jpg'],
    venueId: 'salon-280-san-isidro',
  },
]

function main() {
  const root = path.resolve(__dirname, '..')
  const dbPath = path.resolve(process.env.DATABASE_PATH || path.join(root, 'data', 'noche.sqlite'))
  const db = openDatabase(dbPath)
  const emails = USERS.map((user) => user.email)
  const placeholders = emails.map(() => '?').join(', ')
  db.prepare(`DELETE FROM users WHERE email IN (${placeholders})`).run(...emails)

  const stamp = new Date()
  const expires = nightExpiresAt(stamp).toISOString()
  const created = stamp.toISOString()
  const insertUser = db.prepare(
    `INSERT INTO users (
       id, email, password_hash, name, age, gender, bio, interested_in, created_at,
       birth_date, zodiac, zodiac_priority, zodiac_elements, zodiac_signs, orientation
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, '[]', '[]', ?)`,
  )
  const insertPhoto = db.prepare('INSERT INTO photos (id, user_id, filename, position) VALUES (?, ?, ?, ?)')
  const insertCheckin = db.prepare(
    `INSERT INTO checkins (id, user_id, venue_id, verified, created_at, expires_at) VALUES (?, ?, ?, 1, ?, ?)`,
  )
  const passwordHash = hashPassword(PASSWORD)
  const ids = new Map<string, string>()

  const tx = () => {
    for (const user of USERS) {
      const id = crypto.randomUUID()
      ids.set(user.email, id)
      insertUser.run(
        id,
        user.email,
        passwordHash,
        user.name,
        ageOn(user.birthDate, stamp),
        user.gender,
        user.bio,
        JSON.stringify(attractedTo(user.gender, user.orientation)),
        created,
        user.birthDate,
        user.sign ?? signFromDate(user.birthDate),
        user.orientation,
      )
      user.photos.forEach((filename, index) => insertPhoto.run(crypto.randomUUID(), id, filename, index))
      insertCheckin.run(crypto.randomUUID(), id, user.venueId, created, expires)
    }

    const pair = (a: string, b: string, venueId: string) => {
      const aId = ids.get(a)!
      const bId = ids.get(b)!
      const swipe = db.prepare(
        `INSERT INTO swipes (id, from_user_id, to_user_id, action, venue_id, created_at) VALUES (?, ?, ?, 'like', ?, ?)`,
      )
      swipe.run(crypto.randomUUID(), aId, bId, venueId, created)
      swipe.run(crypto.randomUUID(), bId, aId, venueId, created)
      const [lo, hi] = aId < bId ? [aId, bId] : [bId, aId]
      const matchId = crypto.randomUUID()
      db.prepare('INSERT INTO matches (id, user_lo, user_hi, venue_id, created_at) VALUES (?, ?, ?, ?, ?)').run(
        matchId,
        lo,
        hi,
        venueId,
        created,
      )
      return matchId
    }

    pair('camila@noche.demo', 'alonso@noche.demo', 'bruma-barranco')
    const talking = pair('renata@noche.demo', 'diego@noche.demo', 'bruma-barranco')
    const renata = ids.get('renata@noche.demo')
    if (!renata) throw new Error('Falta Renata en el seed')
    db.prepare('INSERT INTO messages (id, match_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)').run(
      crypto.randomUUID(),
      talking,
      renata,
      '¿Llegaste o sigues en el tráfico?',
      created,
    )
  }

  db.exec('BEGIN IMMEDIATE')
  try {
    tx()
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  db.close()

  console.log('Demo lista. La noche de estos perfiles cierra a las 6:00 a. m. (Lima).')
  console.log('Contraseña de todas las cuentas demo: noche1234')
  console.log('Mujer: lucia@noche.demo')
  console.log('Hombre: mateo@noche.demo')
  console.log('Match en espera (él no puede escribir): alonso@noche.demo con Camila')
  console.log('Chat ya abierto: renata@noche.demo y diego@noche.demo')
}

main()
