/**
 * Verificación de correo según backend-legalcode/docs/openapi/identity.v0.yaml
 * (POST /api/v1/identity/email-verifications/). Confirmar el correo no abre sesión.
 */
import { RegistrationError } from './registration'

export interface EmailVerificationResult {
  account_uuid: string
  status: 'ACTIVE'
  /** true cuando el enlace ya se había usado y la API no escribió nada. */
  already_verified: boolean
}

export interface EmailVerificationClient {
  verifyEmail(token: string): Promise<EmailVerificationResult>
}

/** Lee el token de un hash como «#/verificar-correo?token=...». */
export function verificationTokenFromHash(hash: string): string | null {
  const query = hash.split('?')[1]
  const token = query ? new URLSearchParams(query).get('token') : null
  return token && token.trim() ? token.trim() : null
}

export interface VerificationFailure {
  title: string
  message: string
  canRetry: boolean
}

export function emailVerificationFailure(error: unknown): VerificationFailure {
  const code = error instanceof RegistrationError ? error.code : 'UNEXPECTED_RESPONSE'
  switch (code) {
    case 'INVALID_VERIFICATION_TOKEN':
      return {
        title: 'Enlace no válido',
        message: 'No pudimos verificar tu correo con este enlace. Revisa que lo hayas abierto completo desde el mensaje.',
        canRetry: false,
      }
    case 'VERIFICATION_TOKEN_EXPIRED':
      return {
        title: 'Enlace vencido',
        message: 'Este enlace de verificación ya venció. Todavía no está disponible la solicitud de un enlace nuevo.',
        canRetry: false,
      }
    case 'ACCOUNT_NOT_VERIFIABLE':
      return {
        title: 'Verificación no disponible',
        message: 'Esta cuenta no admite verificación de correo.',
        canRetry: false,
      }
    case 'VALIDATION_ERROR':
      return {
        title: 'Enlace incompleto',
        message: 'El enlace no incluye un código de verificación.',
        canRetry: false,
      }
    case 'NETWORK_ERROR':
      return {
        title: 'Sin conexión',
        message: 'No pudimos conectar con LegalCode. Revisa tu conexión e intenta de nuevo.',
        canRetry: true,
      }
    default:
      return {
        title: 'No pudimos verificar tu correo',
        message: 'Ocurrió un problema inesperado. Intenta de nuevo en unos minutos.',
        canRetry: true,
      }
  }
}
