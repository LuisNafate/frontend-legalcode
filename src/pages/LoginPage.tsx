import { useState, type FormEvent } from 'react'
import { AuthError, type AuthAdapter, type AuthSession } from '../domain/auth'
import { AuthShell } from '../components/AuthShell'

interface LoginPageProps {
  adapter: AuthAdapter
  onAuthenticated: (session: AuthSession) => void
}

export function LoginPage({ adapter, onAuthenticated }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      onAuthenticated(await adapter.login({ email, password }))
    } catch (reason) {
      setError(reason instanceof AuthError ? reason.message : 'No pudimos iniciar sesión. Intenta de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Vuelve a tu ruta"
      description="Continúa donde te quedaste y conserva tu mejor resultado."
    >
      <form id="auth-form" className="auth-form auth-form--short" onSubmit={submit}>
        <label>
          Correo electrónico
          <input autoComplete="email" name="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          Contraseña
          <input autoComplete="current-password" name="password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <button className="forgot-link" disabled title="Se habilitará con el servicio de correo del backend" type="button">¿Olvidaste tu contraseña?</button>
        {error ? <div className="form-error" role="alert">{error}</div> : null}
        <button className="primary-action" disabled={submitting} type="submit">
          {submitting ? 'Verificando…' : 'Iniciar sesión'}
        </button>
        <button className="google-action" disabled title="Se habilitará cuando exista el contrato OAuth del backend" type="button">
          Continuar con Google
          <span>Próximamente</span>
        </button>
        <p className="auth-switch">¿Aún no tienes cuenta? <a href="#/registro">Regístrate</a></p>
      </form>
    </AuthShell>
  )
}

