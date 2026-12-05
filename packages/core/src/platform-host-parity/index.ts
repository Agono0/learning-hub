/**
 * @file index.ts
 * @description Cross-host parity contract (spec 25, PLAT-1041).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Four hosts answer the same domain question and must agree byte for byte, envelope
 * included, because a client should not have to know which host it is talking to (rules 1-2). A
 * host that forks its own logic or its own envelope fails parity rather than being tolerated as a
 * variant (rule 3). This module is the generic half; each domain has its own parity suite (rule 4).
 */

/** The four hosts every parity suite covers. */
export const PARITY_HOSTS = ['web', 'headless', 'mcp', 'cli'] as const

export type ParityHost = (typeof PARITY_HOSTS)[number]

/** A stable signature of an envelope's shape: keys, sorted, with array-ness preserved. */
export function envelopeShape(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(envelopeShape).join(',')}]`
  if (value === null) return 'null'
  if (typeof value !== 'object') return typeof value
  const entries = Object.entries(value as Record<string, unknown>)
    .map(([k, v]) => `${k}:${envelopeShape(v)}`)
    .sort()
  return `{${entries.join(',')}}`
}

/** Hosts whose envelope shape differs from the web host's. */
export function divergentHosts(envelopes: Partial<Record<ParityHost, unknown>>): ParityHost[] {
  const reference = envelopes.web
  if (reference === undefined) return [...PARITY_HOSTS]
  const shape = envelopeShape(reference)
  return PARITY_HOSTS.filter(
    (host) => envelopes[host] !== undefined && envelopeShape(envelopes[host]) !== shape,
  )
}

/** Parity holds when every host that answered has the same envelope shape (rule 2). */
export function parityHolds(envelopes: Partial<Record<ParityHost, unknown>>): boolean {
  return divergentHosts(envelopes).length === 0
}

/** A host that reimplements a domain instead of calling the shared engine breaks parity (rule 3). */
export function hostForksDomain(hostImportsSharedEngine: boolean): boolean {
  return !hostImportsSharedEngine
}
