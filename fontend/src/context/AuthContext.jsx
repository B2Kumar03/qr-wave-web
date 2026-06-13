import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

// Mock users DB (localStorage-backed)
const STORAGE_KEY = 'qrwave_users'
const SESSION_KEY = 'qrwave_session'

function getUsers() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') } catch { return {} }
}
function saveUsers(u) { localStorage.setItem(STORAGE_KEY, JSON.stringify(u)) }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const session = localStorage.getItem(SESSION_KEY)
    if (session) {
      try { setUser(JSON.parse(session)) } catch { localStorage.removeItem(SESSION_KEY) }
    }
    setLoading(false)
  }, [])

  const signUp = async ({ name, email, password }) => {
    await new Promise(r => setTimeout(r, 800))
    const users = getUsers()
    if (users[email]) throw new Error('An account with this email already exists.')
    const newUser = {
      id: crypto.randomUUID(), name, email,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=1A56FF&fontFamily=Sora&fontSize=40&fontWeight=600`,
      plan: 'free', createdAt: new Date().toISOString(),
      qrHistory: [], totalScans: 0
    }
    users[email] = { ...newUser, password }
    saveUsers(users)
    const sessionUser = { ...newUser }
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser))
    setUser(sessionUser)
    return sessionUser
  }

  const signIn = async ({ email, password }) => {
    await new Promise(r => setTimeout(r, 700))
    const users = getUsers()
    const found = users[email]
    if (!found) throw new Error('No account found with this email.')
    if (found.password !== password) throw new Error('Incorrect password.')
    const sessionUser = { ...found }
    delete sessionUser.password
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser))
    setUser(sessionUser)
    return sessionUser
  }

  const signInWithGoogle = async () => {
    await new Promise(r => setTimeout(r, 1000))
    const googleNames = ['Alex Johnson','Sam Patel','Jordan Lee','Riley Chen','Morgan Davis']
    const name = googleNames[Math.floor(Math.random() * googleNames.length)]
    const email = name.toLowerCase().replace(' ','.')+Math.floor(Math.random()*999)+'@gmail.com'
    const users = getUsers()
    let u = Object.values(users).find(x => x.email === email)
    if (!u) {
      u = {
        id: crypto.randomUUID(), name, email,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=1A56FF`,
        plan: 'free', createdAt: new Date().toISOString(), qrHistory: [], totalScans: 0, googleAuth: true
      }
      users[email] = u; saveUsers(users)
    }
    const sessionUser = { ...u }; delete sessionUser.password
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser))
    setUser(sessionUser); return sessionUser
  }

  const signOut = () => {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }

  const updateUser = (updates) => {
    const updated = { ...user, ...updates }
    localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
    const users = getUsers()
    if (users[user.email]) {
      users[user.email] = { ...users[user.email], ...updates }
      saveUsers(users)
    }
    setUser(updated)
  }

  const addToHistory = (qrItem) => {
    const users = getUsers()
    const u = users[user.email]
    if (!u) return
    const history = [qrItem, ...(u.qrHistory || [])].slice(0, 100)
    u.qrHistory = history
    saveUsers(users)
    updateUser({ qrHistory: history })
  }

  const deleteHistoryItem = (id) => {
    const users = getUsers()
    const u = users[user.email]
    if (!u) return
    const history = (u.qrHistory || []).filter(x => x.id !== id)
    u.qrHistory = history; saveUsers(users)
    updateUser({ qrHistory: history })
  }

  const clearHistory = () => {
    const users = getUsers()
    const u = users[user.email]
    if (!u) return
    u.qrHistory = []; saveUsers(users)
    updateUser({ qrHistory: [] })
  }

  return (
    <AuthContext.Provider value={{
      user, loading,
      signUp, signIn, signInWithGoogle, signOut,
      updateUser, addToHistory, deleteHistoryItem, clearHistory,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
