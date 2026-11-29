import { useState } from 'react'
import { AuthShell } from '../components/AuthShell'
import {
  emailVerificationFailure,
  type EmailVerificationClient,
  type EmailVerificationResult,
  type VerificationFailure,
} from '../domain/emailVerification'

interface EmailVerificationPageProps {
  client: EmailVerificationClient
  token: string | null
}

type State =
  | { status: 'ready' }
  | { status: 'submitting' }
  | { status: 'verified'; result: EmailVerificationResult }
  | { status: 'failed'; failure: VerificationFailure }

const MISSING_TOKEN: VerificationFailure = {
  title: 'Enlace incompleto',
  message: 'El enlace no incluye un código de verificación. Ábrelo completo desde el mensaje.',
  canRetry: false,
}

export function EmailVerificationPage({ client, token }: EmailVerificationPageProps) {
  // No se llama a la API al cargar: un escáner de correo podría abrir el enlace.
  const [state, setState] = useState<State>(
    token ? { status: 'ready' } : { status: 'failed', failure: MISSING_TOKEN },
  )

  const confirm = async () => {
    if (!token) return
    setState({ status: 'submitting' })
    try {
      setState({ status: 'verified', result: await client.verifyEmail(token) })
    } catch (reason) {
      setState({ status: 'failed', failure: emailVerificationFailure(reason) })
    }
  }

  if (state.status === 'verified') {
    return (
      <AuthShell title="Cuenta verificada" description="Tu correo quedó confirmado y tu cuenta está activa.">
        <div id="auth-form" className="auth-form auth-form--short" role="status">
          {state.result.already_verified ? (
            <p className="fieldset-note">Este enlace ya se había usado; no fue necesario hacer cambios.</p>
          ) : null}
          <p className="fieldset-note">La verificación no abre una sesión.</p>
        </div>
      </AuthShell>
    )
  }

  if (state.status === 'failed') {
    return (
      <AuthShell title={state.failure.title} description="No pudimos verificar tu correo.">
        <div id="auth-form" className="auth-form auth-form--short">
          <div className="form-error" role="alert">{state.failure.message}</div>
          {state.failure.canRetry ? (
            <button className="primary-action" type="button" onClick={() => void confirm()}>
              Intentar de nuevo
            </button>
          ) : null}
          <p className="auth-switch"><a href="#/registro">Volver al registro</a></p>
        </div>
      </AuthShell>
    )
  }

  const submitting = state.status === 'submitting'
  return (
    <AuthShell title="Confirma tu correo" description="Un paso más para activar tu cuenta de LegalCode.">
      <div id="auth-form" className="auth-form auth-form--short">
        <p className="fieldset-note">Confirma que este correo te pertenece para activar tu cuenta.</p>
        <button className="primary-action" type="button" disabled={submitting} onClick={() => void confirm()}>
          {submitting ? 'Confirmando…' : 'Confirmar mi correo'}
        </button>
      </div>
    </AuthShell>
  )
}
