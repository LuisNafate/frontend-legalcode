import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LearningShell } from '../components/LearningShell'
import type { AuthSession } from '../domain/auth'

const url = '/api/v1/privacy/requests/'
const kinds = {
  ACCESS: 'Acceso', RECTIFY: 'Rectificación', CANCEL: 'Cancelación',
  OPPOSE: 'Oposición', REVOKE_CONSENT: 'Revocación del consentimiento',
}
const statuses: Record<string, string> = {
  RECEIVED: 'Recibida', VERIFYING: 'En verificación', RESPONDED: 'Respondida',
  BLOCKED: 'En bloqueo', EXECUTING: 'En ejecución', COMPLETED: 'Completada', REJECTED: 'Rechazada',
}
type PrivacyRequest = {
  publicId: string; folio: string; kind: keyof typeof kinds; status: string
  dueDate: string; resolution: string | null
}

export function PrivacyPage({ session, onLogout }: { session: AuthSession; onLogout: () => Promise<void> }) {
  const [kind, setKind] = useState<keyof typeof kinds>('ACCESS')
  const [detail, setDetail] = useState('')
  const [requests, setRequests] = useState<PrivacyRequest[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const attempt = useRef<{ payload: string; key: string } | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal }).then((response) => {
      if (!response.ok) throw new Error('No pudimos cargar tus solicitudes.')
      return response.json() as Promise<PrivacyRequest[]>
    }).then(setRequests).catch((reason: Error) => {
      if (!controller.signal.aborted) setError(reason.message)
    })
    return () => controller.abort()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const body = JSON.stringify({ kind, detail })
    if (attempt.current?.payload !== body) attempt.current = { payload: body, key: crypto.randomUUID() }
    try {
      const csrf = document.cookie.split('; ').find((part) => part.startsWith('csrftoken='))?.slice(10)
      if (!csrf) throw new Error('Vuelve a iniciar sesión.')
      const response = await fetch(url, {
        method: 'POST', body,
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf, 'Idempotency-Key': attempt.current.key },
      })
      if (!response.ok) throw new Error('No pudimos registrar tu solicitud.')
      const next: PrivacyRequest = await response.json()
      setRequests((previous) => [next, ...previous.filter((item) => item.publicId !== next.publicId)])
      setDetail('')
      attempt.current = null
    } catch (reason) {
      setError((reason as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <LearningShell session={session} active="privacidad" onLogout={onLogout}>
      <h1>Privacidad</h1>
      <p>Presenta una solicitud y consulta su folio, estado y fecha límite.</p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <form className="auth-form" onSubmit={submit}>
        <label>Tipo de solicitud<select value={kind} onChange={(event) => setKind(event.target.value as keyof typeof kinds)}>
          {Object.entries(kinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Detalle<textarea required maxLength={2000} value={detail} onChange={(event) => setDetail(event.target.value)} /></label>
        <button className="primary-action" disabled={busy}>Registrar solicitud</button>
      </form>
      <section aria-live="polite">
        <h2>Mis solicitudes</h2>
        {requests.length ? <ul>{requests.map((request) => <li key={request.publicId}>
          <strong>{request.folio} · {kinds[request.kind]}</strong>
          <p>{statuses[request.status]} · Fecha límite {request.dueDate}</p>
          {request.resolution && <p>{request.resolution}</p>}
        </li>)}</ul> : <p>Aún no hay solicitudes registradas.</p>}
      </section>
    </LearningShell>
  )
}
