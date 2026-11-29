// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EmailVerificationPage } from './EmailVerificationPage'
import type { EmailVerificationResult } from '../domain/emailVerification'
import { RegistrationError } from '../domain/registration'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement
let root: Root
let verifyEmail: ReturnType<typeof vi.fn<(token: string) => Promise<EmailVerificationResult>>>

async function renderPage(token: string | null) {
  await act(async () => {
    root.render(<EmailVerificationPage client={{ verifyEmail }} token={token} />)
  })
}

async function clickConfirm() {
  const button = [...container.querySelectorAll('button')].find((candidate) =>
    candidate.textContent?.includes('Confirmar mi correo'),
  )
  if (!button) throw new Error('No existe el botón de confirmación')
  await act(async () => { button.click() })
}

const heading = () => container.querySelector('h1')?.textContent

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  verifyEmail = vi.fn<(token: string) => Promise<EmailVerificationResult>>()
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('EmailVerificationPage', () => {
  it('no llama a la API al abrir el enlace y confirma al pulsar el botón', async () => {
    verifyEmail.mockResolvedValue({ account_uuid: 'acc-1', status: 'ACTIVE', already_verified: false })
    await renderPage('token-valido')

    expect(verifyEmail).not.toHaveBeenCalled()
    expect(heading()).toBe('Confirma tu correo')

    await clickConfirm()

    expect(verifyEmail).toHaveBeenCalledWith('token-valido')
    expect(heading()).toBe('Cuenta verificada')
    expect(container.textContent).not.toContain('ya se había usado')
  })

  it('indica cuando el enlace ya se había usado', async () => {
    verifyEmail.mockResolvedValue({ account_uuid: 'acc-1', status: 'ACTIVE', already_verified: true })
    await renderPage('token-usado')
    await clickConfirm()

    expect(heading()).toBe('Cuenta verificada')
    expect(container.textContent).toContain('Este enlace ya se había usado')
  })

  it.each([
    ['INVALID_VERIFICATION_TOKEN', 400, 'Enlace no válido'],
    ['VERIFICATION_TOKEN_EXPIRED', 410, 'Enlace vencido'],
    ['ACCOUNT_NOT_VERIFIABLE', 409, 'Verificación no disponible'],
  ])('muestra un mensaje claro para %s', async (code, status, title) => {
    verifyEmail.mockRejectedValue(new RegistrationError(code, 'x', status))
    await renderPage('token')
    await clickConfirm()

    expect(heading()).toBe(title)
    expect(container.querySelector('[role="alert"]')?.textContent).toBeTruthy()
    expect(container.textContent).not.toContain('Intentar de nuevo')
  })

  it('permite reintentar tras un fallo de red', async () => {
    verifyEmail
      .mockRejectedValueOnce(new RegistrationError('NETWORK_ERROR', 'x'))
      .mockResolvedValueOnce({ account_uuid: 'acc-1', status: 'ACTIVE', already_verified: false })
    await renderPage('token')
    await clickConfirm()
    expect(heading()).toBe('Sin conexión')

    const retry = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Intentar de nuevo')!
    await act(async () => { retry.click() })

    expect(verifyEmail).toHaveBeenCalledTimes(2)
    expect(heading()).toBe('Cuenta verificada')
  })

  it('informa de un enlace sin token sin llamar a la API', async () => {
    await renderPage(null)

    expect(heading()).toBe('Enlace incompleto')
    expect(verifyEmail).not.toHaveBeenCalled()
  })
})
