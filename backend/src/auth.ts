import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const ROUNDS = 8

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, ROUNDS)
}

export function checkPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash)
}

export function jwtSecret(): string {
  return process.env.JWT_SECRET || 'dev-noche-lima-cambia-esto'
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, jwtSecret(), { expiresIn: '7d' })
}

export function verifyToken(token: string): string {
  const payload = jwt.verify(token, jwtSecret()) as { sub?: string }
  if (!payload.sub) throw new Error('token')
  return payload.sub
}
