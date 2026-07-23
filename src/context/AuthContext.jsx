import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { authApi } from '../api/authApi'

const AuthContext = createContext(null)

const TOKEN_KEY    = 'ferr_access'
const REFRESH_KEY  = 'ferr_refresh'
const USER_KEY     = 'ferr_user'

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(USER_KEY)) } catch { return null }
  })
  const [loading, setLoading] = useState(false)
  const refreshTimer          = useRef(null)

  // ── helpers ─────────────────────────────────────────────
  const clearSession = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(REFRESH_KEY)
    sessionStorage.removeItem(USER_KEY)
    setUser(null)
    if (refreshTimer.current) clearTimeout(refreshTimer.current)
  }, [])

  const saveSession = useCallback((data) => {
    sessionStorage.setItem(TOKEN_KEY,   data.accessToken)
    sessionStorage.setItem(REFRESH_KEY, data.refreshToken)
    const userData = {
      id:     data.userId,
      nombre: data.nombre,
      email:  data.email,
      rol:    data.rol,
    }
    sessionStorage.setItem(USER_KEY, JSON.stringify(userData))
    setUser(userData)
    scheduleRefresh(data.expiresIn)
  }, [])

  // Refresh automático 60 seg antes de expirar
  const scheduleRefresh = useCallback((expiresInMs) => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current)
    const delay = Math.max((expiresInMs ?? 3_600_000) - 60_000, 5_000)
    refreshTimer.current = setTimeout(async () => {
      const rt = sessionStorage.getItem(REFRESH_KEY)
      if (!rt) { clearSession(); return }
      try {
        const res = await authApi.refresh(rt)
        saveSession(res.data.data)
      } catch {
        clearSession()
      }
    }, delay)
  }, [clearSession, saveSession])

  // Al montar: si hay sesión guardada, programar refresh según expiración del token
  useEffect(() => {
    const token = sessionStorage.getItem(TOKEN_KEY)
    if (token && user) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        const remaining = payload.exp * 1000 - Date.now()
        if (remaining <= 0) { clearSession(); return }
        scheduleRefresh(remaining)
      } catch { clearSession() }
    }
    return () => { if (refreshTimer.current) clearTimeout(refreshTimer.current) }
  }, [])

  // Limpiar sessionStorage si el usuario cierra la pestaña (pero no si navega)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        // no limpiar al navegar, solo al cerrar la página
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  // ── acciones ────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    setLoading(true)
    try {
      const res = await authApi.login({ email, password })
      saveSession(res.data.data)
      return { ok: true }
    } catch (err) {
      return { ok: false, message: err.response?.data?.error ?? 'Error al iniciar sesión' }
    } finally {
      setLoading(false)
    }
  }, [saveSession])

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const isAdmin = user?.rol === 'ADMIN'
  const isUser  = user?.rol === 'USER'
  const token   = () => sessionStorage.getItem(TOKEN_KEY)

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAdmin, isUser, token }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}
