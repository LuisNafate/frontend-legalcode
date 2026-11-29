import { useEffect, useState } from 'react'
import { createHttpAuthAdapter } from './adapters/httpAuthAdapter'
import { createHttpLearningAdapter } from './adapters/httpLearningAdapter'
import { createMockAuthAdapter } from './adapters/mockAuthAdapter'
import { createMockLearningAdapter } from './adapters/mockLearningAdapter'
import type { AuthSession } from './domain/auth'
import { AdminAccountsPage } from './pages/AdminAccountsPage'
import { CertificatePage } from './pages/CertificatePage'
import { AuditPage } from './pages/AuditPage'
import { CourseCatalogPage } from './pages/CourseCatalogPage'
import { CoursePathPage } from './pages/CoursePathPage'
import { ExercisePage } from './pages/ExercisePage'
import { GlossaryPage } from './pages/GlossaryPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResultPage } from './pages/ResultPage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'

const useHttpIdentity = import.meta.env.VITE_LEGALCODE_IDENTITY === 'http'
const authAdapter = useHttpIdentity ? createHttpAuthAdapter() : createMockAuthAdapter()
const learningAdapter = useHttpIdentity ? createHttpLearningAdapter() : createMockLearningAdapter()

function routeFromHash() {
  return window.location.hash.replace('#/', '') || 'registro'
}

export default function App() {
  const [route, setRoute] = useState(routeFromHash)
  const [session, setSession] = useState<AuthSession | null>(null)
  const [booting, setBooting] = useState(true)
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    const handleHashChange = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', handleHashChange)
    let active = true
    authAdapter.getSession()
      .then((current) => { if (active) setSession(current) })
      .catch(() => { if (active) setSessionError('No pudimos consultar tu sesión. Vuelve a cargar la página.') })
      .finally(() => { if (active) setBooting(false) })
    return () => {
      active = false
      window.removeEventListener('hashchange', handleHashChange)
    }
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
  const [identityPath, search] = route.split('?')
  if (identityPath === 'verificar') {
    const token = new URLSearchParams(search).get('token') ?? ''
    return <VerifyEmailPage key={token} token={token} />
  }
  if (sessionError) return <div className="boot-state" role="alert">{sessionError}</div>
  const segments = route.split('/').filter(Boolean)
  if (session) {
    if (useHttpIdentity && route === 'administracion' && session.user.role === 'ADMIN') {
      return <AdminAccountsPage session={session} onLogout={logout} />
    }
    if (useHttpIdentity && route === 'auditor') return <AuditPage session={session} onLogout={logout} />
    if (useHttpIdentity && route === 'privacidad') return <PrivacyPage session={session} onLogout={logout} />
    if (route === 'inicio') return <HomePage session={session} adapter={learningAdapter} onLogout={logout} />
    if (route === 'cursos') return <CourseCatalogPage session={session} adapter={learningAdapter} onLogout={logout} simulated={!useHttpIdentity} />
    if (segments[0] === 'curso' && segments[1]) {
      const coursePublicId = segments[1]
      if (segments[2] === 'glosario') return <GlossaryPage session={session} adapter={learningAdapter} coursePublicId={coursePublicId} onLogout={logout} />
      if (segments[2] === 'nivel' && segments[3]) return <ExercisePage key={`${coursePublicId}/${segments[3]}`} adapter={learningAdapter} coursePublicId={coursePublicId} nodePublicId={segments[3]} />
      if (segments[2] === 'resultado' && segments[3]) return <ResultPage key={`${coursePublicId}/${segments[3]}`} session={session} adapter={learningAdapter} coursePublicId={coursePublicId} nodePublicId={segments[3]} onLogout={logout} />
      if (segments[2] === 'constancia') return <CertificatePage key={`${coursePublicId}/${segments[3] ?? ''}`} session={session} adapter={learningAdapter} coursePublicId={coursePublicId} versionId={segments[3]} />
      return <CoursePathPage session={session} adapter={learningAdapter} coursePublicId={coursePublicId} onLogout={logout} />
    }
    return <HomePage session={session} adapter={learningAdapter} onLogout={logout} />
  }
  if (route === 'acceso') return <LoginPage adapter={authAdapter} onAuthenticated={authenticated} />
  if (route === 'registro') return <RegisterPage adapter={authAdapter} />
  return <LoginPage adapter={authAdapter} onAuthenticated={authenticated} />
}
