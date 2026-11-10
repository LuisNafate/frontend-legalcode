import { useEffect, useState } from 'react'
import { createMockAuthAdapter } from './adapters/mockAuthAdapter'
import type { AuthSession } from './domain/auth'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'

const authAdapter = createMockAuthAdapter()

function routeFromHash() {
  return window.location.hash.replace('#/', '') || 'registro'
}

export default function App() {
  const [route, setRoute] = useState(routeFromHash)
  const [session, setSession] = useState<AuthSession | null>(null)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    const handleHashChange = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', handleHashChange)
    authAdapter.getSession().then((current) => {
      setSession(current)
      setBooting(false)
    })
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const authenticated = (nextSession: AuthSession) => {
    setSession(nextSession)
    window.location.hash = '/inicio'
  }

  const logout = async () => {
    await authAdapter.logout()
    setSession(null)
    window.location.hash = '/acceso'
  }

  if (booting) return <div className="boot-state">Preparando LegalCode…</div>
  if (route === 'inicio' && session) return <HomePage session={session} onLogout={logout} />
  if (route === 'acceso') return <LoginPage adapter={authAdapter} onAuthenticated={authenticated} />
  return <RegisterPage adapter={authAdapter} onAuthenticated={authenticated} />
}

