import { expect, it } from 'vitest'
import { routeTitle } from './routeTitle'

it('da un título distinto a cada vista e ignora la consulta del hash', () => {
  expect(routeTitle('portada')).toBe('Ética y ley para quien escribe software · LegalCode')
  expect(routeTitle('acceso?google=error')).toBe('Iniciar sesión · LegalCode')
  expect(routeTitle('curso/abc')).toBe('Ruta del curso · LegalCode')
  expect(routeTitle('curso/abc/nivel/xyz')).toBe('Ejercicio · LegalCode')
  expect(routeTitle('curso/abc/constancia')).toBe('Constancia · LegalCode')
  expect(routeTitle('desconocida')).toBe('LegalCode')
})
