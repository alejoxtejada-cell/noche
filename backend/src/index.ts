import 'dotenv/config'
import { execFileSync } from 'child_process'
import fs from 'fs'
import http from 'http'
import path from 'path'
import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { Server } from 'socket.io'
import { verifyToken } from './auth'
import { canAccessMatch, createApp } from './server'

const backendRoot = path.join(__dirname, '..')

function databaseIsEmpty(dbPath: string): boolean {
  if (!fs.existsSync(dbPath)) return true
  let db: DatabaseSync | undefined
  try {
    db = new DatabaseSync(dbPath)
    const table = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()
    if (!table) return true
    const count = db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }
    return count.n === 0
  } catch {
    return true
  } finally {
    db?.close()
  }
}

const dbPath = path.resolve(process.env.DATABASE_PATH || path.join(backendRoot, 'data', 'noche.sqlite'))
if (databaseIsEmpty(dbPath)) {
  execFileSync(process.execPath, [require.resolve('tsx/cli'), 'src/seed.ts'], {
    cwd: backendRoot,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_PATH: dbPath },
  })
}

const port = Number(process.env.PORT || 4721)
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(backendRoot, 'uploads'))

let io: Server | undefined

const ctx = createApp({
  dbPath,
  uploadDir,
  emit: (room, event, payload) => {
    io?.to(room).emit(event, payload)
  },
})

const server = http.createServer(ctx.app)
io = new Server(server, {
  cors: { origin: '*' },
})

io.use((socket, next) => {
  const token = socket.handshake.auth?.token
  if (typeof token !== 'string' || token.length === 0) {
    next(new Error('unauthorized'))
    return
  }
  try {
    socket.data.userId = verifyToken(token)
    next()
  } catch {
    next(new Error('unauthorized'))
  }
})

io.on('connection', (socket) => {
  const userId = socket.data.userId as string
  socket.join(`user:${userId}`)
  socket.on('unirse', (matchId: unknown) => {
    if (typeof matchId === 'string' && canAccessMatch(ctx.db, userId, matchId)) {
      socket.join(`match:${matchId}`)
    }
  })
})

const bundledWeb = path.join(backendRoot, '..', 'mobile', 'dist')
const webDir = process.env.WEB_DIR
  ? path.resolve(process.env.WEB_DIR)
  : fs.existsSync(path.join(bundledWeb, 'index.html'))
    ? bundledWeb
    : ''
if (webDir) {
  ctx.app.use(express.static(webDir))
  ctx.app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/socket.io')) {
      next()
      return
    }
    res.sendFile(path.join(webDir, 'index.html'))
  })
}

server.listen(port, '0.0.0.0', () => {
  console.log(`Noche en http://localhost:${port}`)
})
