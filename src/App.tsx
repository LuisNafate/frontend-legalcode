import { useEffect, useState } from 'react'
import { createHttpRegistrationAdapter } from './adapters/httpAuthAdapter'
import { createMockAuthAdapter } from './adapters/mockAuthAdapter'
import type { AuthSession } from './domain/auth'
import type { RegistrationCreated } from './domain/registration'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { VerificationPendingPage } from './pages/VerificationPendingPage'

// El login sigue simulado; el registro usa la API real de Django.
const authAdapter = createMockAuthAdapter()
const registrationClient = createHttpRegistrationAdapter()

function routeFromHash() {
  return window.location.hash.replace('#/', '') || 'registro'
}

export default function App() {
  const [route, setRoute] = useState(routeFromHash)
  const [session, setSession] = useState<AuthSession | null>(null)
  const [booting, setBooting] = useState(true)
  const [registeredAccount, setRegisteredAccount] = useState<string | null>(null)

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

  const registered = ({ account_uuid }: RegistrationCreated) => {
    setRegisteredAccount(account_uuid)
    window.location.hash = '/verificacion-pendiente'
  }

  const logout = async () => {
    await authAdapter.logout()
    setSession(null)
    window.location.hash = '/acceso'
  }

  if (booting) return <div className="boot-state">Preparando LegalCode…</div>
  if (route === 'inicio' && session) return <HomePage session={session} onLogout={logout} />
  if (route === 'acceso') return <LoginPage adapter={authAdapter} onAuthenticated={authenticated} />
  if (route === 'verificacion-pendiente') return <VerificationPendingPage accountUuid={registeredAccount} />
  return <RegisterPage client={registrationClient} onRegistered={registered} />
}

