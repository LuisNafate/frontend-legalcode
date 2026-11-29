/**
 * Registro local contra Django según backend-legalcode/docs/openapi/identity.v0.yaml.
 * El alta no abre sesión: solo devuelve el UUID público de una cuenta INACTIVE.
 */

export interface LegalDocument {
  document_uuid: string
  type: 'TERMS' | 'PRIVACY_NOTICE'
  version: string
  url: string
  effective_from: string
}

export interface ProcessingPurpose {
  purpose_uuid: string
  code: string
  description: string
  type: 'REQUIRED' | 'OPTIONAL'
}

export interface RegistrationOptions {
  terms: LegalDocument
  privacy_notice: LegalDocument
  purposes: ProcessingPurpose[]
}

export interface PurposeDecision {
  purpose_uuid: string
  granted: boolean
}

export interface RegistrationRequest {
  email: string
  password: string
  full_name: string
  declares_legal_age: true
  terms_document_uuid: string
  purposes: PurposeDecision[]
}

export interface RegistrationCreated {
  account_uuid: string
}

export type RegistrationErrorCode =
  | 'INVALID_IDEMPOTENCY_KEY'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'IDEMPOTENCY_IN_PROGRESS'
  | 'EMAIL_ALREADY_REGISTERED'
  | 'VALIDATION_ERROR'
  | 'TERMS_NOT_CURRENT'
  | 'PURPOSE_NOT_CURRENT'
  | 'REQUIRED_PURPOSE_NOT_GRANTED'
  | 'REGISTRATION_CONFIGURATION_INVALID'
  | 'NETWORK_ERROR'
  | 'UNEXPECTED_RESPONSE'

export type FieldErrors = Record<string, unknown>

export class RegistrationError extends Error {
  constructor(
    public readonly code: RegistrationErrorCode | string,
    message: string,
    public readonly status?: number,
    public readonly fields?: FieldErrors,
  ) {
    super(message)
    this.name = 'RegistrationError'
  }
}

export interface RegistrationClient {
  getRegistrationOptions(signal?: AbortSignal): Promise<RegistrationOptions>
  /** Reintentar la misma solicitud reutiliza su Idempotency-Key; cualquier cambio usa una nueva. */
  register(request: RegistrationRequest): Promise<RegistrationCreated>
}

export interface RegistrationFormValues {
  fullName: string
  email: string
  password: string
  /** Casilla única que cubre todas las finalidades REQUIRED devueltas por la API. */
  primaryPurposesAccepted: boolean
  /** Decisiones independientes sobre finalidades OPTIONAL, por purpose_uuid. */
  optionalPurposes: Record<string, boolean>
}

export function buildRegistrationRequest(
  options: RegistrationOptions,
  values: RegistrationFormValues,
): RegistrationRequest {
  return {
    email: values.email.trim(),
    password: values.password,
    full_name: values.fullName.trim(),
    declares_legal_age: true,
    terms_document_uuid: options.terms.document_uuid,
    purposes: options.purposes.map((purpose) => ({
      purpose_uuid: purpose.purpose_uuid,
      granted:
        purpose.type === 'REQUIRED'
          ? values.primaryPurposesAccepted
          : values.optionalPurposes[purpose.purpose_uuid] === true,
    })),
  }
}

const FIELD_LABELS: Record<string, string> = {
  email: 'Correo electrónico',
  password: 'Contraseña',
  full_name: 'Nombre completo',
  declares_legal_age: 'Mayoría de edad',
  terms_document_uuid: 'Términos',
  purposes: 'Finalidades',
}

function collectMessages(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(collectMessages)
  if (value && typeof value === 'object') return Object.values(value).flatMap(collectMessages)
  return []
}

export function describeFieldErrors(fields: FieldErrors | undefined): string[] {
  if (!fields) return []
  return Object.entries(fields).flatMap(([field, value]) =>
    collectMessages(value).map((message) => `${FIELD_LABELS[field] ?? field}: ${message}`),
  )
}

export function registrationErrorMessage(error: unknown): string {
  if (!(error instanceof RegistrationError)) {
    return 'No pudimos crear tu cuenta. Intenta de nuevo.'
  }
  switch (error.code) {
    case 'EMAIL_ALREADY_REGISTERED':
      return 'Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.'
    case 'VALIDATION_ERROR':
      return 'Revisa los datos marcados.'
    case 'TERMS_NOT_CURRENT':
    case 'PURPOSE_NOT_CURRENT':
      return 'Los documentos legales se actualizaron. Revísalos y vuelve a confirmar.'
    case 'REQUIRED_PURPOSE_NOT_GRANTED':
      return 'Debes aceptar todas las finalidades necesarias.'
    case 'IDEMPOTENCY_IN_PROGRESS':
      return 'Tu solicitud sigue en proceso. Vuelve a intentar en unos segundos.'
    case 'REGISTRATION_CONFIGURATION_INVALID':
      return 'El registro no está disponible por el momento. Intenta más tarde.'
    case 'NETWORK_ERROR':
      return 'No pudimos conectar con LegalCode. Revisa tu conexión e intenta de nuevo.'
    default:
      return 'No pudimos crear tu cuenta. Intenta de nuevo.'
  }
}
