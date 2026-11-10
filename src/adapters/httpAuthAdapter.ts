import type { AuthAdapter } from '../domain/auth'

/**
 * Punto de integración reservado. No se implementa hasta que exista un contrato
 * HTTP aprobado en docs/coordination/CONTRACTS.md.
 */
export function createHttpAuthAdapter(): AuthAdapter {
  throw new Error('La integración HTTP de identidad aún no tiene un contrato aprobado.')
}

