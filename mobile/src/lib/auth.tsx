import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from './api'
import { connectSocket, disconnectSocket } from './realtime'
import { clearToken, loadToken, saveToken } from './storage'
import type { Gender, Orientation, User } from './types'
import type { Sign } from './zodiac'

type RegisterInput = {
  email: string
  password: string
  name: string
  age?: number
  birthDate?: string
  zodiac?: Sign
  orientation?: Orientation
  gender: Gender
  bio: string
  interestedIn?: Gender[]
}

type AuthValue = {
  token: string | null
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<string>
  logout: () => Promise<void>
  reload: (explicitToken?: string) => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const saved = await loadToken()
      if (!saved) {
        if (alive) setLoading(false)
        return
      }
      try {
        const { usuario } = await api.me(saved)
        if (!alive) return
        setToken(saved)
        setUser(usuario)
        connectSocket(saved)
      } catch {
        await clearToken()
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const reload = useCallback(
    async (explicitToken?: string) => {
      const current = explicitToken ?? token
      if (!current) return
      const { usuario } = await api.me(current)
      setUser(usuario)
    },
    [token],
  )

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password)
    await saveToken(res.token)
    setToken(res.token)
    setUser(res.usuario)
    connectSocket(res.token)
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    const res = await api.registro(input)
    await saveToken(res.token)
    setToken(res.token)
    setUser(res.usuario)
    connectSocket(res.token)
    return res.token
  }, [])

  const logout = useCallback(async () => {
    disconnectSocket()
    await clearToken()
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ token, user, loading, login, register, logout, reload, setUser }),
    [token, user, loading, login, register, logout, reload],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth fuera del proveedor')
  return value
}
