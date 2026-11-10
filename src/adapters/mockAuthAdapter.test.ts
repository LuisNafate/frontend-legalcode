import { beforeEach, describe, expect, it } from 'vitest'
import { createMockAuthAdapter } from './mockAuthAdapter'
import { AuthError, LEGAL_VERSIONS, type RegistrationInput } from '../domain/auth'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() { return this.data.size }
  clear() { this.data.clear() }
  getItem(key: string) { return this.data.get(key) ?? null }
  key(index: number) { return [...this.data.keys()][index] ?? null }
  removeItem(key: string) { this.data.delete(key) }
  setItem(key: string, value: string) { this.data.set(key, value) }
}

const validRegistration: RegistrationInput = {
  fullName: 'Ana López Pérez',
  email: 'ANA@EJEMPLO.MX',
  password: 'una-clave-segura',
  ageOfMajorityDeclared: true,
  acceptedTermsVersion: LEGAL_VERSIONS.terms,
  acknowledgedPrivacyNoticeVersion: LEGAL_VERSIONS.privacyNotice,
  acceptedRequiredPurposes: ['ACCOUNT_AND_SECURITY', 'LEARNING_PROGRESS'],
  productUpdatesAccepted: false,
}

describe('mockAuthAdapter', () => {
  let storage: MemoryStorage

  beforeEach(() => { storage = new MemoryStorage() })

  it.each([
    ['ageOfMajorityDeclared', false, 'AGE_DECLARATION_REQUIRED'],
    ['acceptedTermsVersion', null, 'TERMS_REQUIRED'],
    ['acknowledgedPrivacyNoticeVersion', null, 'PRIVACY_NOTICE_REQUIRED'],
    ['acceptedRequiredPurposes', ['ACCOUNT_AND_SECURITY'], 'PURPOSES_REQUIRED'],
  ] as const)('rechaza registro sin evidencia requerida: %s', async (field, value, code) => {
    const adapter = createMockAuthAdapter(storage)
    await expect(adapter.register({ ...validRegistration, [field]: value })).rejects.toMatchObject({ code })
  })

  it('rechaza datos básicos inválidos antes de crear evidencia', async () => {
    const adapter = createMockAuthAdapter(storage)
    await expect(adapter.register({ ...validRegistration, email: 'sin-arroba' })).rejects.toMatchObject({ code: 'INPUT_INVALID' })
  })

  it('registra con UUID público, normaliza el correo y abre sesión', async () => {
    const adapter = createMockAuthAdapter(storage)
    const session = await adapter.register(validRegistration)

    expect(session.user.publicId).toMatch(/^[0-9a-f-]{36}$/)
    expect(session.user.email).toBe('ana@ejemplo.mx')
    expect(await adapter.getSession()).toEqual(session)
  })

  it('no conserva la contraseña en texto claro', async () => {
    const adapter = createMockAuthAdapter(storage)
    await adapter.register(validRegistration)

    expect(storage.getItem('legalcode.mock.accounts.v1')).not.toContain(validRegistration.password)
  })

  it('permite volver a acceder y cerrar sesión', async () => {
    const adapter = createMockAuthAdapter(storage)
    await adapter.register(validRegistration)
    await adapter.logout()

    const session = await adapter.login({ email: 'ana@ejemplo.mx', password: validRegistration.password })
    expect(session.user.fullName).toBe(validRegistration.fullName)
    await adapter.logout()
    expect(await adapter.getSession()).toBeNull()
  })

  it('rechaza cuentas duplicadas e inicio con credenciales incorrectas', async () => {
    const adapter = createMockAuthAdapter(storage)
    await adapter.register(validRegistration)
    await expect(adapter.register(validRegistration)).rejects.toMatchObject({ code: 'EMAIL_IN_USE' })
    await expect(adapter.login({ email: validRegistration.email, password: 'incorrecta' })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' })
  })
})

