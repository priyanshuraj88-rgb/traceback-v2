import { createContext, useContext, useEffect, useState } from 'react'
import { call, getToken, setToken } from './api.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

// Keeps track of who is logged in, for every page
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!getToken()) return setReady(true)
    call('me')
      .then((u) => { if (!u) setToken(''); setUser(u) })
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  // fn is 'login' or 'register'
  async function signIn(fn, p) {
    const result = await call(fn, { p })
    setToken(result.token)
    setUser(result.user)
    return result.user
  }
  async function signOut() {
    try { await call('logout') } catch { /* already logged out */ }
    setToken('')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, ready, signIn, signOut }}>{children}</AuthContext.Provider>
}
