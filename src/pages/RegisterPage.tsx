import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  RegistrationError,
  buildRegistrationRequest,
  describeFieldErrors,
  registrationErrorMessage,
  type RegistrationClient,
  type RegistrationCreated,
  type RegistrationOptions,
} from '../domain/registration'
import { AuthShell } from '../components/AuthShell'

interface RegisterPageProps {
  client: RegistrationClient
  onRegistered: (created: RegistrationCreated) => void
}

interface FormState {
  fullName: string
  email: string
  password: string
  ageOfMajorityDeclared: boolean
  termsAccepted: boolean
  privacyNoticeAcknowledged: boolean
  grantedPurposes: Record<string, boolean>
}

const initialForm: FormState = {
  fullName: '',
  email: '',
  password: '',
  ageOfMajorityDeclared: false,
  termsAccepted: false,
  privacyNoticeAcknowledged: false,
  grantedPurposes: {},
}

type OptionsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; options: RegistrationOptions }

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })

export function RegisterPage({ client, onRegistered }: RegisterPageProps) {
  const [form, setForm] = useState<FormState>(initialForm)
  const [optionsState, setOptionsState] = useState<OptionsState>({ status: 'loading' })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [legalInfo, setLegalInfo] = useState<'terms' | 'privacy' | null>(null)

  const loadOptions = useCallback(
    async (signal?: AbortSignal) => {
      setOptionsState({ status: 'loading' })
      try {
        const options = await client.getRegistrationOptions(signal)
        setOptionsState({ status: 'ready', options })
      } catch (reason) {
        if (signal?.aborted) return
        setOptionsState({
          status: 'error',
          message:
            reason instanceof RegistrationError && reason.code === 'REGISTRATION_CONFIGURATION_INVALID'
              ? 'El registro no está disponible por el momento.'
              : 'No pudimos cargar los documentos legales.',
        })
      }
    },
    [client],
  )

  useEffect(() => {
    const controller = new AbortController()
    void loadOptions(controller.signal)
    return () => controller.abort()
  }, [loadOptions])

  const togglePurpose = (purposeUuid: string, checked: boolean) => {
    setForm((current) => ({
      ...current,
      grantedPurposes: { ...current.grantedPurposes, [purposeUuid]: checked },
    }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (optionsState.status !== 'ready' || submitting) return
    const { options } = optionsState
    setError('')
    setFieldErrors([])

    if (!form.ageOfMajorityDeclared) return setError('Debes declarar que eres mayor de edad.')
    if (!form.termsAccepted) return setError('Debes aceptar los Términos vigentes.')
    if (!form.privacyNoticeAcknowledged) {
      return setError('Debes confirmar que leíste el Aviso de privacidad.')
    }
    const missingRequired = options.purposes.some(
      (purpose) => purpose.type === 'REQUIRED' && form.grantedPurposes[purpose.purpose_uuid] !== true,
    )
    if (missingRequired) return setError('Debes aceptar las finalidades necesarias para usar la plataforma.')

    setSubmitting(true)
    try {
      onRegistered(await client.register(buildRegistrationRequest(options, form)))
    } catch (reason) {
      setError(registrationErrorMessage(reason))
      if (reason instanceof RegistrationError) {
        setFieldErrors(describeFieldErrors(reason.fields))
        if (reason.code === 'TERMS_NOT_CURRENT' || reason.code === 'PURPOSE_NOT_CURRENT') {
          setForm((current) => ({
            ...current,
            termsAccepted: false,
            privacyNoticeAcknowledged: false,
            grantedPurposes: {},
          }))
          void loadOptions()
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const options = optionsState.status === 'ready' ? optionsState.options : null
  const requiredPurposes = options?.purposes.filter((purpose) => purpose.type === 'REQUIRED') ?? []
  const optionalPurposes = options?.purposes.filter((purpose) => purpose.type === 'OPTIONAL') ?? []
  const shownDocument = legalInfo === 'terms' ? options?.terms : legalInfo === 'privacy' ? options?.privacy_notice : null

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
            maxLength={150}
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
            maxLength={254}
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
            minLength={12}
            maxLength={128}
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <span className="field-help" id="password-help">Usa al menos 12 caracteres.</span>
        </label>

        {optionsState.status === 'loading' ? (
          <p className="fieldset-note" role="status">Cargando documentos legales…</p>
        ) : null}

        {optionsState.status === 'error' ? (
          <div className="form-error" role="alert">
            {optionsState.message}{' '}
            <button className="inline-link" type="button" onClick={() => void loadOptions()}>
              Reintentar
            </button>
          </div>
        ) : null}

        {options ? (
          <>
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
                  checked={form.termsAccepted}
                  onChange={(event) => setForm({ ...form, termsAccepted: event.target.checked })}
                />
                <span>Acepto los <button className="inline-link" type="button" onClick={(event) => { event.preventDefault(); setLegalInfo('terms') }}>Términos de uso</button> vigentes.</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={form.privacyNoticeAcknowledged}
                  onChange={(event) => setForm({ ...form, privacyNoticeAcknowledged: event.target.checked })}
                />
                <span>Confirmo que leí el <button className="inline-link" type="button" onClick={(event) => { event.preventDefault(); setLegalInfo('privacy') }}>Aviso de privacidad</button>.</span>
              </label>
            </fieldset>

            {requiredPurposes.length > 0 ? (
              <fieldset>
                <legend>Finalidades necesarias</legend>
                <p className="fieldset-note">Sin estas finalidades no podemos crear ni operar tu cuenta.</p>
                {requiredPurposes.map((purpose) => (
                  <label className="check-row" key={purpose.purpose_uuid}>
                    <input
                      type="checkbox"
                      checked={form.grantedPurposes[purpose.purpose_uuid] === true}
                      onChange={(event) => togglePurpose(purpose.purpose_uuid, event.target.checked)}
                    />
                    <span>{purpose.description}</span>
                  </label>
                ))}
              </fieldset>
            ) : null}

            {optionalPurposes.length > 0 ? (
              <fieldset className="optional-consent">
                <legend>Opcional</legend>
                {optionalPurposes.map((purpose) => (
                  <label className="check-row" key={purpose.purpose_uuid}>
                    <input
                      type="checkbox"
                      checked={form.grantedPurposes[purpose.purpose_uuid] === true}
                      onChange={(event) => togglePurpose(purpose.purpose_uuid, event.target.checked)}
                    />
                    <span>{purpose.description} Puedo retirarlo después.</span>
                  </label>
                ))}
              </fieldset>
            ) : null}
          </>
        ) : null}

        {shownDocument ? (
          <aside className="legal-summary" aria-live="polite">
            <div>
              <strong>{legalInfo === 'terms' ? 'Términos de uso' : 'Aviso de privacidad'}</strong>
              <button type="button" onClick={() => setLegalInfo(null)} aria-label="Cerrar información legal">Cerrar</button>
            </div>
            <p>
              Versión {shownDocument.version}, vigente desde el {formatDate(shownDocument.effective_from)}.{' '}
              <a href={shownDocument.url} target="_blank" rel="noopener noreferrer">Consultar el documento completo</a>.
            </p>
          </aside>
        ) : null}

        {error ? (
          <div className="form-error" role="alert">
            {error}
            {fieldErrors.length > 0 ? (
              <ul>{fieldErrors.map((message) => <li key={message}>{message}</li>)}</ul>
            ) : null}
          </div>
        ) : null}
        <button className="primary-action" disabled={submitting || !options} type="submit">
          {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
        <p className="auth-switch">¿Ya tienes cuenta? <a href="#/acceso">Inicia sesión</a></p>
      </form>
    </AuthShell>
  )
}
