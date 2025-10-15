// src/components/AuthProvider.tsx
import React, { createContext, useContext, useEffect, useState } from 'react'
import { me, login as apiLogin, logout as apiLogout } from '@/lib/auth'
import type { User } from '@/lib/auth'

type Ctx = {
  user: User
  loading: boolean
  refresh: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthCtx = createContext<Ctx>({
  user: null,
  loading: true,
  refresh: async () => {},
  login: async () => {},
  logout: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null)
  const [loading, setLoading] = useState(true)

  async function refresh() {
    setLoading(true)
    try {
      const data = await me()
      setUser(data)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  async function login(email: string, password: string) {
    await apiLogin(email, password)
    await refresh()
  }

  async function logout() {
    await apiLogout()
    setUser(null)
  }

  return (
    <AuthCtx.Provider value={{ user, loading, refresh, login, logout }}>
      {children}
    </AuthCtx.Provider>
  )
}

export function useAuth() {
  return useContext(AuthCtx)
}
