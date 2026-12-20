import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { apiRequest, getStoredToken, setStoredToken } from '../api/client'
import type { User } from '../types/workflow'
import { AuthContext } from './auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredToken()))

  useEffect(() => {
    let active = true

    async function loadCurrentUser() {
      const existingToken = getStoredToken()
      if (!existingToken) {
        if (active) setLoading(false)
        return
      }

      try {
        const data = await apiRequest<{ user: User }>('/auth/me')
        if (active) {
          setUser(data.user)
          setToken(existingToken)
        }
      } catch {
        setStoredToken(null)
        if (active) {
          setUser(null)
          setToken(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadCurrentUser()
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setStoredToken(data.token)
    setToken(data.token)
    setUser(data.user)
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const data = await apiRequest<{ token: string; user: User }>(
        '/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        },
      )
      setStoredToken(data.token)
      setToken(data.token)
      setUser(data.user)
    },
    [],
  )

  const logout = useCallback(() => {
    setStoredToken(null)
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
