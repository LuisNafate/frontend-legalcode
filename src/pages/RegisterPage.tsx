import { useState, type FormEvent } from 'react'
import type { AuthAdapter, AuthSession, RegistrationInput, RequiredPurpose } from '../domain/auth'
import { AuthError, LEGAL_VERSIONS } from '../domain/auth'
import { AuthShell } from '../components/AuthShell'

interface RegisterPageProps {
  adapter: AuthAdapter
  onAuthenticated: (session: AuthSession) => void
}

const initialForm: RegistrationInput = {
  fullName: '',
  email: '',
  password: '',
  ageOfMajorityDeclared: false,
  acceptedTermsVersion: null,
  acknowledgedPrivacyNoticeVersion: null,
  acceptedRequiredPurposes: [],
  productUpdatesAccepted: false,
}

export function RegisterPage({ adapter, onAuthenticated }: RegisterPageProps) {
  const [form, setForm] = useState<RegistrationInput>(initialForm)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [legalInfo, setLegalInfo] = useState<'terms' | 'privacy' | null>(null)

  const togglePurpose = (purpose: RequiredPurpose, checked: boolean) => {
    setForm((current) => ({
      ...current,
      acceptedRequiredPurposes: checked
        ? [...new Set([...current.acceptedRequiredPurposes, purpose])]
        : current.acceptedRequiredPurposes.filter((item) => item !== purpose),
    }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      onAuthenticated(await adapter.register(form))
    } catch (reason) {
      setError(reason instanceof AuthError ? reason.message : 'No pudimos crear tu cuenta. Intenta de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Crea tu cuenta"
      description="Guarda tu avance, estrellas y futuras constancias en un solo lugar."
    >
      <form id="auth-form" className="auth-form" onSubmit={submit}>
        <label>
          Nombre completo
          <input
            autoComplete="name"
            name="name"
            required
            minLength={3}
            value={form.fullName}
            onChange={(event) => setForm({ ...form, fullName: event.target.value })}
          />
        </label>
        <label>
          Correo electrónico
          <input
            autoComplete="email"
            name="email"
            type="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </label>
        <label>
          Contraseña
          <input
            aria-describedby="password-help"
            autoComplete="new-password"
            name="password"
            type="password"
            minLength={10}
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <span className="field-help" id="password-help">Usa al menos 10 caracteres.</span>
        </label>

        <fieldset>
          <legend>Confirmaciones necesarias</legend>
          <label className="check-row">
            <input
              type="checkbox"
              checked={form.ageOfMajorityDeclared}
              onChange={(event) => setForm({ ...form, ageOfMajorityDeclared: event.target.checked })}
            />
            <span>Declaro que soy mayor de 18 años.</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={form.acceptedTermsVersion === LEGAL_VERSIONS.terms}
              onChange={(event) => setForm({
                ...form,
                acceptedTermsVersion: event.target.checked ? LEGAL_VERSIONS.terms : null,
              })}
            />
            <span>Acepto los <button className="inline-link" type="button" onClick={(event) => { event.preventDefault(); setLegalInfo('terms') }}>Términos de uso</button> vigentes.</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={form.acknowledgedPrivacyNoticeVersion === LEGAL_VERSIONS.privacyNotice}
              onChange={(event) => setForm({
                ...form,
                acknowledgedPrivacyNoticeVersion: event.target.checked ? LEGAL_VERSIONS.privacyNotice : null,
              })}
            />
            <span>Confirmo que leí el <button className="inline-link" type="button" onClick={(event) => { event.preventDefault(); setLegalInfo('privacy') }}>Aviso de privacidad</button>.</span>
          </label>
        </fieldset>

        <fieldset>
          <legend>Finalidades necesarias</legend>
          <p className="fieldset-note">Sin estas finalidades no podemos crear ni operar tu cuenta.</p>
          <label className="check-row">
            <input
              type="checkbox"
              checked={form.acceptedRequiredPurposes.includes('ACCOUNT_AND_SECURITY')}
              onChange={(event) => togglePurpose('ACCOUNT_AND_SECURITY', event.target.checked)}
            />
            <span>Crear mi cuenta, autenticarme y proteger el acceso.</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={form.acceptedRequiredPurposes.includes('LEARNING_PROGRESS')}
              onChange={(event) => togglePurpose('LEARNING_PROGRESS', event.target.checked)}
            />
            <span>Guardar mi progreso, resultados y constancias.</span>
          </label>
        </fieldset>

        <fieldset className="optional-consent">
          <legend>Opcional</legend>
          <label className="check-row">
            <input
              type="checkbox"
              checked={form.productUpdatesAccepted}
              onChange={(event) => setForm({ ...form, productUpdatesAccepted: event.target.checked })}
            />
            <span>Quiero recibir novedades educativas de LegalCode. Puedo retirarlo después.</span>
          </label>
        </fieldset>

        {legalInfo ? (
          <aside className="legal-summary" aria-live="polite">
            <div>
              <strong>{legalInfo === 'terms' ? 'Términos de uso' : 'Aviso de privacidad'}</strong>
              <button type="button" onClick={() => setLegalInfo(null)} aria-label="Cerrar información legal">Cerrar</button>
            </div>
            <p>
              {legalInfo === 'terms'
                ? `Versión ${LEGAL_VERSIONS.terms}. Regula el uso educativo de la cuenta, el acceso personal y la conducta dentro de LegalCode.`
                : `Versión ${LEGAL_VERSIONS.privacyNotice}. Explica qué datos se usarán para operar la cuenta y conservar el avance. El texto jurídico íntegro se incorporará antes de conectar el registro real.`}
            </p>
          </aside>
        ) : null}

        {error ? <div className="form-error" role="alert">{error}</div> : null}
        <button className="primary-action" disabled={submitting} type="submit">
          {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
        <p className="auth-switch">¿Ya tienes cuenta? <a href="#/acceso">Inicia sesión</a></p>
      </form>
    </AuthShell>
  )
}

