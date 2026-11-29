// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RegisterPage } from './RegisterPage'
import type {
  RegistrationClient,
  RegistrationOptions,
  RegistrationRequest,
} from '../domain/registration'
import {
  AGE_DECLARATION_TEXT,
  PRIMARY_PURPOSES_CONSENT_TEXT,
  SIMPLIFIED_PRIVACY_NOTICE,
} from '../domain/privacyNoticeText'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// Respuesta simulada con varias finalidades de cada tipo; no depende de la BD local.
const options: RegistrationOptions = {
  terms: {
    document_uuid: '30000000-0000-4000-8000-000000000001',
    type: 'TERMS',
    version: 'sim-1',
    url: 'https://example.test/terminos',
    effective_from: '2026-11-01T00:00:00Z',
  },
  privacy_notice: {
    document_uuid: '30000000-0000-4000-8000-000000000002',
    type: 'PRIVACY_NOTICE',
    version: 'sim-1',
    url: 'https://example.test/aviso-integral',
    effective_from: '2026-11-01T00:00:00Z',
  },
  purposes: [
    { purpose_uuid: 'req-1', code: 'R1', description: 'Primaria uno simulada', type: 'REQUIRED' },
    { purpose_uuid: 'req-2', code: 'R2', description: 'Primaria dos simulada', type: 'REQUIRED' },
    { purpose_uuid: 'opt-1', code: 'O1', description: 'Opcional uno simulada', type: 'OPTIONAL' },
    { purpose_uuid: 'req-3', code: 'R3', description: 'Primaria tres simulada', type: 'REQUIRED' },
    { purpose_uuid: 'opt-2', code: 'O2', description: 'Opcional dos simulada', type: 'OPTIONAL' },
    { purpose_uuid: 'opt-3', code: 'O3', description: 'Opcional tres simulada', type: 'OPTIONAL' },
  ],
}

let container: HTMLDivElement
let root: Root
let register: ReturnType<typeof vi.fn<(request: RegistrationRequest) => Promise<{ account_uuid: string }>>>
let onRegistered: ReturnType<typeof vi.fn<(created: { account_uuid: string }) => void>>

async function renderPage() {
  const client: RegistrationClient = {
    getRegistrationOptions: async () => options,
    register,
  }
  await act(async () => {
    root.render(<RegisterPage client={client} onRegistered={onRegistered} />)
  })
}

function checkboxByText(text: string): HTMLInputElement {
  const label = [...container.querySelectorAll('label')].find((candidate) =>
    candidate.textContent?.includes(text),
  )
  const input = label?.querySelector<HTMLInputElement>('input[type="checkbox"]')
  if (!input) throw new Error(`No existe la casilla: ${text}`)
  return input
}

function fieldByName(name: string): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>(`input[name="${name}"]`)
  if (!input) throw new Error(`No existe el campo: ${name}`)
  return input
}

async function type(input: HTMLInputElement, value: string) {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  await act(async () => {
    setValue.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

async function click(input: HTMLInputElement) {
  await act(async () => { input.click() })
}

async function submit() {
  const form = container.querySelector('form')!
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
}

async function fillBasicsWithAgeAndTerms() {
  await type(fieldByName('name'), 'Persona Simulada')
  await type(fieldByName('email'), 'persona.simulada@example.test')
  await type(fieldByName('password'), 'contrasena-simulada-larga')
  await click(checkboxByText(AGE_DECLARATION_TEXT))
  await click(checkboxByText('Acepto los'))
}

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  register = vi.fn(async () => ({ account_uuid: '40000000-0000-4000-8000-000000000001' }))
  onRegistered = vi.fn<(created: { account_uuid: string }) => void>()
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('RegisterPage', () => {
  it('muestra el Aviso Simplificado con enlace visible al Aviso Integral de la API', async () => {
    await renderPage()

    expect(container.textContent).toContain(SIMPLIFIED_PRIVACY_NOTICE.body)
    const link = [...container.querySelectorAll('a')].find(
      (anchor) => anchor.textContent === options.privacy_notice.url,
    )
    expect(link?.getAttribute('href')).toBe(options.privacy_notice.url)

    const notice = container.querySelector('[aria-labelledby="simplified-notice-title"]')!
    const button = container.querySelector('button[type="submit"]')!
    expect(notice.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('presenta una sola casilla obligatoria desmarcada que lista las primarias de la API', async () => {
    await renderPage()

    const primary = checkboxByText(PRIMARY_PURPOSES_CONSENT_TEXT)
    expect(primary.checked).toBe(false)
    const covered = [...container.querySelectorAll('#primary-purposes-list li')].map((li) => li.textContent)
    expect(covered).toEqual(['Primaria uno simulada', 'Primaria dos simulada', 'Primaria tres simulada'])

    // Las primarias no tienen casilla propia; las opcionales sí, desmarcadas.
    for (const description of covered) {
      expect(() => checkboxByText(description!)).toThrow()
    }
    for (const description of ['Opcional uno simulada', 'Opcional dos simulada', 'Opcional tres simulada']) {
      expect(checkboxByText(description).checked).toBe(false)
    }
    expect(checkboxByText(AGE_DECLARATION_TEXT).checked).toBe(false)
    expect(checkboxByText('Acepto los').checked).toBe(false)
  })

  it('bloquea el envío si la casilla de finalidades primarias está desmarcada', async () => {
    await renderPage()
    await fillBasicsWithAgeAndTerms()

    await submit()

    expect(register).not.toHaveBeenCalled()
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('finalidades primarias')
  })

  it('envía todas las primarias aceptadas y todas las opcionales desmarcadas sin campos extra', async () => {
    await renderPage()
    await fillBasicsWithAgeAndTerms()
    await click(checkboxByText(PRIMARY_PURPOSES_CONSENT_TEXT))

    await submit()

    expect(register).toHaveBeenCalledTimes(1)
    expect(register.mock.calls[0][0]).toEqual({
      email: 'persona.simulada@example.test',
      password: 'contrasena-simulada-larga',
      full_name: 'Persona Simulada',
      declares_legal_age: true,
      terms_document_uuid: options.terms.document_uuid,
      purposes: [
        { purpose_uuid: 'req-1', granted: true },
        { purpose_uuid: 'req-2', granted: true },
        { purpose_uuid: 'opt-1', granted: false },
        { purpose_uuid: 'req-3', granted: true },
        { purpose_uuid: 'opt-2', granted: false },
        { purpose_uuid: 'opt-3', granted: false },
      ],
    })
    expect(onRegistered).toHaveBeenCalledWith({ account_uuid: '40000000-0000-4000-8000-000000000001' })
  })

  it('trata cada finalidad opcional de forma independiente', async () => {
    await renderPage()
    await fillBasicsWithAgeAndTerms()
    await click(checkboxByText(PRIMARY_PURPOSES_CONSENT_TEXT))
    await click(checkboxByText('Opcional dos simulada'))

    await submit()

    const granted = register.mock.calls[0][0].purposes.filter((purpose) => purpose.granted)
    expect(granted.map((purpose) => purpose.purpose_uuid)).toEqual(['req-1', 'req-2', 'req-3', 'opt-2'])
  })
})
