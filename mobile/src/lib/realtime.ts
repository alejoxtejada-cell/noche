import { io, type Socket } from 'socket.io-client'
import { API_URL } from './api'

type Handler = (event: string, payload: unknown) => void

const handlers = new Set<Handler>()
let socket: Socket | null = null
let joinedMatch: string | null = null

export function onRealtime(handler: Handler) {
  handlers.add(handler)
  return () => handlers.delete(handler)
}

function fanout(event: string, payload: unknown) {
  handlers.forEach((handler) => handler(event, payload))
}

export function connectSocket(token: string) {
  socket?.disconnect()
  socket = io(API_URL || undefined, {
    auth: { token },
    transports: ['websocket', 'polling'],
  })
  socket.on('connect', () => {
    if (joinedMatch) socket?.emit('unirse', joinedMatch)
  })
  socket.on('match', (payload) => fanout('match', payload))
  socket.on('mensaje', (payload) => fanout('mensaje', payload))
  return socket
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
  joinedMatch = null
}

export function joinMatch(matchId: string) {
  joinedMatch = matchId
  socket?.emit('unirse', matchId)
}
