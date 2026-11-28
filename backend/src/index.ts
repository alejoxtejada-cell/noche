import 'dotenv/config'
import http from 'http'
import path from 'path'
import { Server } from 'socket.io'
import { verifyToken } from './auth'
import { canAccessMatch, createApp } from './server'

const port = Number(process.env.PORT || 4721)
const dbPath = path.resolve(process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'noche.sqlite'))
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'))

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

server.listen(port, '0.0.0.0', () => {
  console.log(`Noche API en http://localhost:${port}`)
})
