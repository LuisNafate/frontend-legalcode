import {
  RegistrationError,
  type RegistrationClient,
  type RegistrationCreated,
  type RegistrationOptions,
  type RegistrationRequest,
} from '../domain/registration'
import type { EmailVerificationClient, EmailVerificationResult } from '../domain/emailVerification'

/**
 * Adaptador HTTP del registro local (backend-legalcode/docs/frontend-registration-contract.md).
 * Incluye la verificación de correo. El inicio de sesión sigue en el adaptador mock hasta
 * que su contrato deje de ser borrador.
 */

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface HttpRegistrationAdapterOptions {
  /** Vacío usa rutas relativas; en desarrollo Vite redirige /api a Django. */
  baseUrl?: string
  fetch?: FetchLike
  createIdempotencyKey?: () => string
}

const OPTIONS_PATH = '/api/v1/identity/registration-options/'
const REGISTRATIONS_PATH = '/api/v1/identity/registrations/'

async function sha256Hex(value: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

function errorFromResponse(status: number, body: unknown): RegistrationError {
  if (body && typeof body === 'object' && typeof (body as { code?: unknown }).code === 'string') {
    const { code, detail, fields } = body as { code: string; detail?: unknown; fields?: unknown }
    return new RegistrationError(
      code,
      typeof detail === 'string' ? detail : code,
      status,
      fields && typeof fields === 'object' ? (fields as Record<string, unknown>) : undefined,
    )
  }
  return new RegistrationError('UNEXPECTED_RESPONSE', `Respuesta inesperada (${status}).`, status)
}

function isRegistrationOptions(value: unknown): value is RegistrationOptions {
  const options = value as RegistrationOptions | null
  return Boolean(
    options &&
      typeof options.terms?.document_uuid === 'string' &&
      typeof options.privacy_notice?.document_uuid === 'string' &&
      Array.isArray(options.purposes),
  )
}

export function createHttpRegistrationAdapter(
  options: HttpRegistrationAdapterOptions = {},
): RegistrationClient {
  const baseUrl = (options.baseUrl ?? import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
  const fetchImpl: FetchLike = options.fetch ?? ((input, init) => globalThis.fetch(input, init))
  const createKey = options.createIdempotencyKey ?? (() => `registration-${crypto.randomUUID()}`)

  // Solo en memoria: la huella es un SHA-256 del cuerpo, nunca la contraseña en claro.
  let pending: { fingerprint: string; key: string } | null = null

  return {
    async getRegistrationOptions(signal) {
      let response: Response
      try {
        response = await fetchImpl(`${baseUrl}${OPTIONS_PATH}`, {
          headers: { Accept: 'application/json' },
          signal,
        })
      } catch (reason) {
        if (signal?.aborted) throw reason
        throw new RegistrationError('NETWORK_ERROR', 'No fue posible conectar con la API.')
      }
      const body = await readJson(response)
      if (response.status !== 200) throw errorFromResponse(response.status, body)
      if (!isRegistrationOptions(body)) {
        throw new RegistrationError('UNEXPECTED_RESPONSE', 'Opciones de registro incompletas.', 200)
      }
      return body
    },

    async register(request: RegistrationRequest): Promise<RegistrationCreated> {
      const payload = JSON.stringify(request)
      const fingerprint = await sha256Hex(payload)
      if (!pending || pending.fingerprint !== fingerprint) {
        pending = { fingerprint, key: createKey() }
      }
      const { key } = pending

      let response: Response
      try {
        response = await fetchImpl(`${baseUrl}${REGISTRATIONS_PATH}`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Idempotency-Key': key,
          },
          body: payload,
        })
      } catch {
        // Se conserva la llave: el reintento idéntico debe reutilizarla.
        throw new RegistrationError('NETWORK_ERROR', 'No fue posible conectar con la API.')
      }

      const body = await readJson(response)
      if (response.status === 201) {
        const accountUuid = (body as { account_uuid?: unknown } | null)?.account_uuid
        if (typeof accountUuid !== 'string') {
          throw new RegistrationError('UNEXPECTED_RESPONSE', 'Respuesta de registro incompleta.', 201)
        }
        return { account_uuid: accountUuid }
      }

      const error = errorFromResponse(response.status, body)
      if (error.code === 'IDEMPOTENCY_KEY_REUSED' || error.code === 'INVALID_IDEMPOTENCY_KEY') {
        pending = null
      }
      throw error
    },
  }
}

const EMAIL_VERIFICATIONS_PATH = '/api/v1/identity/email-verifications/'

export interface HttpEmailVerificationAdapterOptions {
  baseUrl?: string
  fetch?: FetchLike
}

export function createHttpEmailVerificationAdapter(
  options: HttpEmailVerificationAdapterOptions = {},
): EmailVerificationClient {
  const baseUrl = (options.baseUrl ?? import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
  const fetchImpl: FetchLike = options.fetch ?? ((input, init) => globalThis.fetch(input, init))

  return {
    async verifyEmail(token: string): Promise<EmailVerificationResult> {
      let response: Response
      try {
        response = await fetchImpl(`${baseUrl}${EMAIL_VERIFICATIONS_PATH}`, {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })
      } catch {
        throw new RegistrationError('NETWORK_ERROR', 'No fue posible conectar con la API.')
      }
      const body = await readJson(response)
      if (response.status !== 200) throw errorFromResponse(response.status, body)
      const result = body as Partial<EmailVerificationResult> | null
      if (
        typeof result?.account_uuid !== 'string' ||
        result.status !== 'ACTIVE' ||
        typeof result.already_verified !== 'boolean'
      ) {
        throw new RegistrationError('UNEXPECTED_RESPONSE', 'Respuesta de verificación incompleta.', 200)
      }
      return {
        account_uuid: result.account_uuid,
        status: 'ACTIVE',
        already_verified: result.already_verified,
      }
    },
  }
}
