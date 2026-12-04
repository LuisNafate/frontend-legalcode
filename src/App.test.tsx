// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import App from './App'

afterEach(cleanup)

it('abre la portada pública y enlaza las rutas de acceso y registro', () => {
  window.location.hash = ''
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Ética y ley/)
  expect(screen.getByRole('link', { name: 'Iniciar sesión' }).getAttribute('href')).toBe('#/acceso')
  expect(screen.getByRole('link', { name: 'Crear cuenta' }).getAttribute('href')).toBe('#/registro')
  expect(screen.getAllByTestId('lex-animado').some((lex) => lex.getAttribute('class')?.includes('landing__lex'))).toBe(true)
})

it('al cambiar de vista actualiza el título y lleva el foco al encabezado', async () => {
  window.location.hash = ''
  render(<App />)
  expect(document.title).toBe('Ética y ley para quien escribe software · LegalCode')
  act(() => {
    window.location.hash = '/registro'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
  await waitFor(() => expect(document.title).toBe('Crear cuenta · LegalCode'))
  await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'))
})
