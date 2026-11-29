import { describe, expect, it } from 'vitest'
import { createHttpEmailVerificationAdapter, createHttpRegistrationAdapter } from './httpAuthAdapter'
import { verificationTokenFromHash } from '../domain/emailVerification'
import {
  RegistrationError,
  buildRegistrationRequest,
  describeFieldErrors,
  type RegistrationOptions,
} from '../domain/registration'

const options: RegistrationOptions = {
  terms: {
    document_uuid: '20000000-0000-4000-8000-000000000001',
    type: 'TERMS',
    version: 'dev-1',
    url: 'https://example.test/terms',
    effective_from: '2026-11-28T00:00:00Z',
  },
  privacy_notice: {
    document_uuid: '20000000-0000-4000-8000-000000000002',
    type: 'PRIVACY_NOTICE',
    version: 'dev-1',
    url: 'https://example.test/privacy',
    effective_from: '2026-11-28T00:00:00Z',
  },
  purposes: [
    { purpose_uuid: 'p-required', code: 'ACCOUNT', description: 'Cuenta', type: 'REQUIRED' },
    { purpose_uuid: 'p-optional', code: 'NEWS', description: 'Novedades', type: 'OPTIONAL' },
  ],
}

const request = buildRegistrationRequest(options, {
  fullName: '  Persona Ficticia ',
  email: ' persona@example.test ',
  password: 'contrasena-ficticia-larga',
  primaryPurposesAccepted: true,
  optionalPurposes: {},
})

interface Call { url: string; init?: RequestInit }

function fakeFetch(responses: Array<Response | Error>) {
  const calls: Call[] = []
  const fetch = async (url: string, init?: RequestInit) => {
    calls.push({ url, init })
    const next = responses.shift()
    if (!next) throw new Error('sin respuesta preparada')
    if (next instanceof Error) throw next
    return next
  }
  return { calls, fetch }
}

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } })

const keyOf = (call: Call) => (call.init?.headers as Record<string, string>)['Idempotency-Key']

function sequentialKeys() {
  let n = 0
  return () => `registration-key-${String(++n).padStart(4, '0')}`
}

describe('buildRegistrationRequest', () => {
  it('envía UUID públicos, todas las finalidades con su decisión y datos recortados', () => {
    expect(request).toEqual({
      email: 'persona@example.test',
      password: 'contrasena-ficticia-larga',
      full_name: 'Persona Ficticia',
      declares_legal_age: true,
      terms_document_uuid: options.terms.document_uuid,
      purposes: [
        { purpose_uuid: 'p-required', granted: true },
        { purpose_uuid: 'p-optional', granted: false },
      ],
    })
  })
})

describe('httpRegistrationAdapter', () => {
  it('consulta las opciones de registro', async () => {
    const { calls, fetch } = fakeFetch([json(200, options)])
    const adapter = createHttpRegistrationAdapter({ baseUrl: 'http://api.test/', fetch })

    await expect(adapter.getRegistrationOptions()).resolves.toEqual(options)
    expect(calls[0].url).toBe('http://api.test/api/v1/identity/registration-options/')
  })

  it('traduce 503 de opciones a RegistrationError con su código', async () => {
    const { fetch } = fakeFetch([
      json(503, { code: 'REGISTRATION_CONFIGURATION_INVALID', detail: 'x' }),
    ])
    const adapter = createHttpRegistrationAdapter({ fetch })
    await expect(adapter.getRegistrationOptions()).rejects.toMatchObject({
      code: 'REGISTRATION_CONFIGURATION_INVALID',
      status: 503,
    })
  })

  it('hace POST con Idempotency-Key y devuelve solo account_uuid', async () => {
    const { calls, fetch } = fakeFetch([json(201, { account_uuid: 'acc-1' })])
    const adapter = createHttpRegistrationAdapter({ fetch, createIdempotencyKey: sequentialKeys() })

    await expect(adapter.register(request)).resolves.toEqual({ account_uuid: 'acc-1' })
    expect(calls[0].url).toBe('/api/v1/identity/registrations/')
    expect(calls[0].init?.method).toBe('POST')
    expect(keyOf(calls[0])).toBe('registration-key-0001')
    expect(JSON.parse(String(calls[0].init?.body))).toEqual(request)
  })

  it('reutiliza la llave al reintentar la misma solicitud tras un fallo de red', async () => {
    const { calls, fetch } = fakeFetch([
      new TypeError('Failed to fetch'),
      json(201, { account_uuid: 'acc-1' }, { 'Idempotency-Replayed': 'true' }),
    ])
    const adapter = createHttpRegistrationAdapter({ fetch, createIdempotencyKey: sequentialKeys() })

    await expect(adapter.register(request)).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    await expect(adapter.register({ ...request })).resolves.toEqual({ account_uuid: 'acc-1' })
    expect(keyOf(calls[0])).toBe(keyOf(calls[1]))
  })

  it('reutiliza la llave cuando la API indica que la solicitud sigue en proceso', async () => {
    const { calls, fetch } = fakeFetch([
      json(409, { code: 'IDEMPOTENCY_IN_PROGRESS', detail: 'x' }),
      json(201, { account_uuid: 'acc-1' }),
    ])
    const adapter = createHttpRegistrationAdapter({ fetch, createIdempotencyKey: sequentialKeys() })

    await expect(adapter.register(request)).rejects.toMatchObject({ code: 'IDEMPOTENCY_IN_PROGRESS' })
    await adapter.register(request)
    expect(keyOf(calls[0])).toBe(keyOf(calls[1]))
  })

  it('genera una llave nueva si cambia cualquier campo', async () => {
    const { calls, fetch } = fakeFetch([
      json(409, { code: 'EMAIL_ALREADY_REGISTERED', detail: 'x' }),
      json(201, { account_uuid: 'acc-2' }),
    ])
    const adapter = createHttpRegistrationAdapter({ fetch, createIdempotencyKey: sequentialKeys() })

    await expect(adapter.register(request)).rejects.toMatchObject({ code: 'EMAIL_ALREADY_REGISTERED' })
    await adapter.register({ ...request, email: 'otra@example.test' })
    expect(keyOf(calls[0])).not.toBe(keyOf(calls[1]))
  })

  it('descarta la llave tras IDEMPOTENCY_KEY_REUSED', async () => {
    const { calls, fetch } = fakeFetch([
      json(409, { code: 'IDEMPOTENCY_KEY_REUSED', detail: 'x' }),
      json(201, { account_uuid: 'acc-3' }),
    ])
    const adapter = createHttpRegistrationAdapter({ fetch, createIdempotencyKey: sequentialKeys() })

    await expect(adapter.register(request)).rejects.toBeInstanceOf(RegistrationError)
    await adapter.register(request)
    expect(keyOf(calls[0])).not.toBe(keyOf(calls[1]))
  })

  it('expone los errores de campo de VALIDATION_ERROR', async () => {
    const { fetch } = fakeFetch([
      json(422, {
        code: 'VALIDATION_ERROR',
        detail: 'x',
        fields: { password: ['Muy corta.'], purposes: { 0: { purpose_uuid: ['Inválido.'] } } },
      }),
    ])
    const adapter = createHttpRegistrationAdapter({ fetch })

    const error = await adapter.register(request).catch((reason: RegistrationError) => reason)
    expect(error).toMatchObject({ code: 'VALIDATION_ERROR', status: 422 })
    expect(describeFieldErrors((error as RegistrationError).fields)).toEqual([
      'Contraseña: Muy corta.',
      'Finalidades: Inválido.',
    ])
  })

  it('rechaza respuestas sin cuerpo JSON reconocible', async () => {
    const { fetch } = fakeFetch([new Response('<html>', { status: 502 })])
    const adapter = createHttpRegistrationAdapter({ fetch })
    await expect(adapter.register(request)).rejects.toMatchObject({ code: 'UNEXPECTED_RESPONSE', status: 502 })
  })
})

describe('httpEmailVerificationAdapter', () => {
  const verified = { account_uuid: 'acc-1', status: 'ACTIVE', already_verified: false }

  it('envía el token por POST y devuelve el resultado', async () => {
    const { calls, fetch } = fakeFetch([json(200, verified)])
    const adapter = createHttpEmailVerificationAdapter({ fetch })

    await expect(adapter.verifyEmail('token-abc')).resolves.toEqual(verified)
    expect(calls[0].url).toBe('/api/v1/identity/email-verifications/')
    expect(calls[0].init?.method).toBe('POST')
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ token: 'token-abc' })
  })

  it.each([
    [400, 'INVALID_VERIFICATION_TOKEN'],
    [410, 'VERIFICATION_TOKEN_EXPIRED'],
    [409, 'ACCOUNT_NOT_VERIFIABLE'],
  ])('traduce %s a su código', async (status, code) => {
    const { fetch } = fakeFetch([json(status, { code, detail: 'x' })])
    const adapter = createHttpEmailVerificationAdapter({ fetch })

    await expect(adapter.verifyEmail('t')).rejects.toMatchObject({ code, status })
  })

  it('distingue fallos de red y respuestas incompletas', async () => {
    const { fetch } = fakeFetch([new TypeError('Failed to fetch'), json(200, { account_uuid: 'acc-1' })])
    const adapter = createHttpEmailVerificationAdapter({ fetch })

    await expect(adapter.verifyEmail('t')).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    await expect(adapter.verifyEmail('t')).rejects.toMatchObject({ code: 'UNEXPECTED_RESPONSE' })
  })
})

describe('verificationTokenFromHash', () => {
  it('lee y decodifica el token del hash', () => {
    expect(verificationTokenFromHash('#/verificar-correo?token=abc%3Adef')).toBe('abc:def')
    expect(verificationTokenFromHash('#/verificar-correo')).toBeNull()
    expect(verificationTokenFromHash('#/verificar-correo?token=')).toBeNull()
  })
})
