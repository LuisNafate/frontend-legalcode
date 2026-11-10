export const LEGAL_VERSIONS = {
  terms: '2026-11-10',
  privacyNotice: '2026-11-10',
  purposes: '2026-11-10',
} as const

export type RequiredPurpose = 'ACCOUNT_AND_SECURITY' | 'LEARNING_PROGRESS'

export const REQUIRED_PURPOSES: readonly RequiredPurpose[] = [
  'ACCOUNT_AND_SECURITY',
  'LEARNING_PROGRESS',
]

export interface RegistrationInput {
  fullName: string
  email: string
  password: string
  ageOfMajorityDeclared: boolean
  acceptedTermsVersion: string | null
  acknowledgedPrivacyNoticeVersion: string | null
  acceptedRequiredPurposes: RequiredPurpose[]
  productUpdatesAccepted: boolean
}

export interface LoginInput {
  email: string
  password: string
}

export interface AuthUser {
  publicId: string
  fullName: string
  email: string
  role: 'USER'
}

export interface AuthSession {
  user: AuthUser
  issuedAt: string
}

export type AuthErrorCode =
  | 'INPUT_INVALID'
  | 'AGE_DECLARATION_REQUIRED'
  | 'TERMS_REQUIRED'
  | 'PRIVACY_NOTICE_REQUIRED'
  | 'PURPOSES_REQUIRED'
  | 'EMAIL_IN_USE'
  | 'INVALID_CREDENTIALS'

export class AuthError extends Error {
  constructor(public readonly code: AuthErrorCode, message: string) {
    super(message)
    this.name = 'AuthError'
  }
}

export interface AuthAdapter {
  getSession(): Promise<AuthSession | null>
  register(input: RegistrationInput): Promise<AuthSession>
  login(input: LoginInput): Promise<AuthSession>
  logout(): Promise<void>
}

