import {
  AuthError,
  LEGAL_VERSIONS,
  REQUIRED_PURPOSES,
  type AuthAdapter,
  type AuthSession,
  type AuthUser,
  type LoginInput,
  type RegistrationInput,
} from '../domain/auth'

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

interface MockAccount {
  user: AuthUser
  passwordDigest: string
  registrationEvidence: Omit<RegistrationInput, 'password'>
}

const ACCOUNTS_KEY = 'legalcode.mock.accounts.v1'
const SESSION_KEY = 'legalcode.mock.session.v1'

const normalizeEmail = (email: string) => email.trim().toLocaleLowerCase('es-MX')

async function digest(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function parseAccounts(storage: StorageLike): MockAccount[] {
  const raw = storage.getItem(ACCOUNTS_KEY)
  if (!raw) return []

  try {
    return JSON.parse(raw) as MockAccount[]
  } catch {
    storage.removeItem(ACCOUNTS_KEY)
    return []
  }
}

function assertRegistrationEvidence(input: RegistrationInput): void {
  const email = normalizeEmail(input.email)
  if (input.fullName.trim().length < 3 || !email.includes('@') || input.password.length < 10) {
    throw new AuthError('INPUT_INVALID', 'Revisa tu nombre, correo y contraseña.')
  }
  if (!input.ageOfMajorityDeclared) {
    throw new AuthError('AGE_DECLARATION_REQUIRED', 'Debes declarar que eres mayor de edad.')
  }
  if (input.acceptedTermsVersion !== LEGAL_VERSIONS.terms) {
    throw new AuthError('TERMS_REQUIRED', 'Debes aceptar los Términos vigentes.')
  }
  if (input.acknowledgedPrivacyNoticeVersion !== LEGAL_VERSIONS.privacyNotice) {
    throw new AuthError('PRIVACY_NOTICE_REQUIRED', 'Debes confirmar que leíste el Aviso de privacidad.')
  }
  const hasAllPurposes = REQUIRED_PURPOSES.every((purpose) =>
    input.acceptedRequiredPurposes.includes(purpose),
  )
  if (!hasAllPurposes) {
    throw new AuthError('PURPOSES_REQUIRED', 'Debes aceptar las finalidades necesarias para usar la plataforma.')
  }
}

export function createMockAuthAdapter(storage: StorageLike = window.sessionStorage): AuthAdapter {
  return {
    async getSession() {
      const raw = storage.getItem(SESSION_KEY)
      if (!raw) return null
      try {
        return JSON.parse(raw) as AuthSession
      } catch {
        storage.removeItem(SESSION_KEY)
        return null
      }
    },

    async register(input) {
      assertRegistrationEvidence(input)
      const email = normalizeEmail(input.email)
      const accounts = parseAccounts(storage)
      if (accounts.some((account) => account.user.email === email)) {
        throw new AuthError('EMAIL_IN_USE', 'Ya existe una cuenta con este correo.')
      }

      const user: AuthUser = {
        publicId: crypto.randomUUID(),
        fullName: input.fullName.trim(),
        email,
        role: 'USER',
      }
      const { password: _password, ...registrationEvidence } = input
      const account: MockAccount = {
        user,
        passwordDigest: await digest(input.password),
        registrationEvidence: { ...registrationEvidence, email },
      }
      storage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]))

      const session = { user, issuedAt: new Date().toISOString() }
      storage.setItem(SESSION_KEY, JSON.stringify(session))
      return session
    },

    async login(input: LoginInput) {
      const email = normalizeEmail(input.email)
      const passwordDigest = await digest(input.password)
      const account = parseAccounts(storage).find(
        (candidate) => candidate.user.email === email && candidate.passwordDigest === passwordDigest,
      )
      if (!account) {
        throw new AuthError('INVALID_CREDENTIALS', 'El correo o la contraseña no coinciden.')
      }
      const session = { user: account.user, issuedAt: new Date().toISOString() }
      storage.setItem(SESSION_KEY, JSON.stringify(session))
      return session
    },

    async logout() {
      storage.removeItem(SESSION_KEY)
    },
  }
}

