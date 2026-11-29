import { AuthShell } from '../components/AuthShell'

interface VerificationPendingPageProps {
  accountUuid: string | null
}

export function VerificationPendingPage({ accountUuid }: VerificationPendingPageProps) {
  return (
    <AuthShell
      title="Verificación pendiente"
      description="Tu cuenta se creó, pero todavía no está activa."
    >
      <div id="auth-form" className="auth-form auth-form--short" role="status">
        <p className="fieldset-note">
          Para activarla tendrás que confirmar tu correo electrónico. El registro no abre una sesión.
        </p>
        <p className="fieldset-note">
          En este entorno de desarrollo no se envía un correo real: el enlace de verificación aparece en la consola del worker.
        </p>
        {accountUuid ? (
          <p className="field-help">Folio de registro: <code>{accountUuid}</code></p>
        ) : null}
        <p className="auth-switch"><a href="#/registro">Volver al registro</a></p>
      </div>
    </AuthShell>
  )
}
