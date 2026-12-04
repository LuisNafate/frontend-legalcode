// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import App from './App'
import { AvisoCookies } from './components/AvisoCookies'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

it('una ruta inexistente muestra la página 404 con salidas', async () => {
  window.location.hash = '/no-existe'
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'No encontramos esta página' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Ir a la portada' }).getAttribute('href')).toBe('#/')
})

it('la página de cookies lista lo que se guarda en el navegador', () => {
  window.location.hash = '/cookies'
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Cookies y almacenamiento' })).toBeTruthy()
  expect(screen.getByRole('rowheader', { name: 'sessionid' })).toBeTruthy()
})

it('el aviso de cookies aparece una vez y no vuelve tras cerrarlo', () => {
  const { unmount } = render(<AvisoCookies />)
  fireEvent.click(screen.getByRole('button', { name: 'Entendido' }))
  expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).toBeNull()
  unmount()
  render(<AvisoCookies />)
  expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).toBeNull()
})
