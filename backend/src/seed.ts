import 'dotenv/config'
import path from 'path'
import crypto from 'crypto'
import { hashPassword } from './auth'
import { openDatabase } from './db'
import { writePortraits } from './portraits'
import { nightExpiresAt } from './time'

const PASSWORD = 'noche1234'

type DemoUser = {
  email: string
  name: string
  age: number
  gender: 'mujer' | 'hombre' | 'otro'
  bio: string
  interestedIn: Array<'mujer' | 'hombre' | 'otro'>
  photos: string[]
  venueId: string
}

const USERS: DemoUser[] = [
  {
    email: 'lucia@noche.demo',
    name: 'Lucía Vega',
    age: 27,
    gender: 'mujer',
    bio: 'Barranco de noche, ceviche tarde y gente que sabe irse a tiempo.',
    interestedIn: ['hombre'],
    photos: ['seed/lucia.png', 'seed/lucia-2.png'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'mateo@noche.demo',
    name: 'Mateo Ríos',
    age: 29,
    gender: 'hombre',
    bio: 'Arquitecto. Si hay buena música me quedo. Si hay cola, me voy.',
    interestedIn: ['mujer'],
    photos: ['seed/mateo.png', 'seed/mateo-2.png'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'camila@noche.demo',
    name: 'Camila Paredes',
    age: 26,
    gender: 'mujer',
    bio: 'Diseño y bares chicos. Hoy salí sin plan.',
    interestedIn: ['hombre'],
    photos: ['seed/camila.png'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'diego@noche.demo',
    name: 'Diego Salazar',
    age: 31,
    gender: 'hombre',
    bio: 'Cocino los domingos. Entre semana, un trago y conversación corta.',
    interestedIn: ['mujer'],
    photos: ['seed/diego.png'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'renata@noche.demo',
    name: 'Renata Quispe',
    age: 24,
    gender: 'mujer',
    bio: 'Bailo mal y aun así salgo. Cuéntame algo que no esté en tu bio.',
    interestedIn: ['hombre'],
    photos: ['seed/renata.png'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'alonso@noche.demo',
    name: 'Alonso Benavides',
    age: 28,
    gender: 'hombre',
    bio: 'Vivo cerca. Si el local está lleno, mejor todavía.',
    interestedIn: ['mujer'],
    photos: ['seed/alonso.png'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'sofia@noche.demo',
    name: 'Sofía Palacios',
    age: 27,
    gender: 'otro',
    bio: 'Vinilos, fotos y planes que no sean un brunch.',
    interestedIn: ['otro'],
    photos: ['seed/sofia.png'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'kenji@noche.demo',
    name: 'Kenji Mori',
    age: 26,
    gender: 'otro',
    bio: 'Mitad estudio, mitad pista. Hoy toca pista.',
    interestedIn: ['otro'],
    photos: ['seed/kenji.png'],
    venueId: 'bruma-barranco',
  },
  {
    email: 'andrea@noche.demo',
    name: 'Andrea Castro',
    age: 30,
    gender: 'mujer',
    bio: 'Miraflores, pero solo si hay mesa.',
    interestedIn: ['hombre'],
    photos: ['seed/andrea.png'],
    venueId: 'azotea-miraflores',
  },
  {
    email: 'luis@noche.demo',
    name: 'Luis Fernández',
    age: 33,
    gender: 'hombre',
    bio: 'Una copa, cero drama.',
    interestedIn: ['mujer'],
    photos: ['seed/luis.png'],
    venueId: 'salon-280-san-isidro',
  },
]

function main() {
  const root = path.resolve(__dirname, '..')
  const dbPath = path.resolve(process.env.DATABASE_PATH || path.join(root, 'data', 'noche.sqlite'))
  const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(root, 'uploads'))
  const seedDir = path.join(uploadDir, 'seed')
  writePortraits(seedDir)

  const db = openDatabase(dbPath)
  const emails = USERS.map((user) => user.email)
  const placeholders = emails.map(() => '?').join(', ')
  db.prepare(`DELETE FROM users WHERE email IN (${placeholders})`).run(...emails)

  const stamp = new Date()
  const expires = nightExpiresAt(stamp).toISOString()
  const created = stamp.toISOString()
  const insertUser = db.prepare(
    `INSERT INTO users (id, email, password_hash, name, age, gender, bio, interested_in, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        user.age,
        user.gender,
        user.bio,
        JSON.stringify(user.interestedIn),
        created,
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
