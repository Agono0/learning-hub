/**
 * View helpers for the developer settings screen (PRM-125, PRM-126).
 *
 * The rules are in `@learning-hub/core/permissions/tokens`; this file names a state, writes the
 * expiry and last-used lines, and groups the capabilities a person may hand to a token so the
 * checklist reads by area instead of as one long list.
 */
import type { TokenState } from '@learning-hub/core/permissions/tokens'

export function stateKey(state: TokenState): string {
  return `tokens.state.${state}`
}

export function stateTone(state: TokenState): 'success' | 'warning' | 'danger' | 'neutral' {
  if (state === 'active') return 'success'
  if (state === 'overlapping' || state === 'unused') return 'warning'
  if (state === 'revoked' || state === 'expired') return 'danger'
  return 'neutral'
}

/** The expiry line, in whole days. */
export function expiryLine(days: number): { key: string; n: number } {
  return days <= 0 ? { key: 'tokens.expiry.today', n: 0 } : { key: 'tokens.expiry.days', n: days }
}

/** Last use, as one of four sentences rather than a raw timestamp. */
export function lastUsedLine(
  lastUsedAt: string | null,
  nowMs: number,
): { key: string; n?: number } {
  if (!lastUsedAt) return { key: 'tokens.used.never' }
  const at = Date.parse(lastUsedAt)
  if (!Number.isFinite(at)) return { key: 'tokens.used.never' }
  const minutes = Math.max(0, Math.round((nowMs - at) / 60_000))
  if (minutes < 60) return { key: 'tokens.used.minutes', n: minutes }
  const hours = Math.round(minutes / 60)
  if (hours < 48) return { key: 'tokens.used.hours', n: hours }
  return { key: 'tokens.used.days', n: Math.round(hours / 24) }
}

/** Group the offerable capabilities by their area prefix, in a stable order. */
export function capabilityGroups(
  capabilities: readonly string[],
): { area: string; ids: string[] }[] {
  const byArea = new Map<string, string[]>()
  for (const id of capabilities) {
    const area = id.split('.')[0] ?? 'other'
    const bucket = byArea.get(area)
    if (bucket) bucket.push(id)
    else byArea.set(area, [id])
  }
  return [...byArea.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([area, ids]) => ({ area, ids: ids.sort() }))
}

/** The expiry choices the dialog offers, in days. */
export const EXPIRY_CHOICES = [7, 30, 90, 365] as const

/** Whether a token can be rotated or revoked right now. */
export function canManage(state: TokenState): boolean {
  return state !== 'revoked' && state !== 'expired'
}

/** The date the overlap ends, when one is running. */
export function overlapRunning(overlapEndsAt: string | null, nowMs: number): boolean {
  if (!overlapEndsAt) return false
  const at = Date.parse(overlapEndsAt)
  return Number.isFinite(at) && at > nowMs
}
