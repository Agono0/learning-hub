/**
 * Extending and ending a grant (spec 09 COL-1172). An owner may extend up to ninety days from now
 * and may end a grant at once; a member may do neither to their own grant. Every change keeps the
 * old and the new end so the log can show what happened.
 */
import { GRANT_MAX_MS } from './temporary'

export interface GrantChange {
  kind: 'extended' | 'ended'
  principalId: string
  actorId: string
  oldEndMs: number | null
  newEndMs: number | null
  atMs: number
}

export type ExtendRefusal = 'grant.self' | 'grant.not-owner' | 'grant.ended' | 'grant.too-far'

/** Why an extension is refused, or null when it is allowed. */
export function extendRefusal(input: {
  actorId: string
  principalId: string
  actorIsOwner: boolean
  nowMs: number
  expiresAtMs: number | null
}): ExtendRefusal | null {
  if (input.actorId === input.principalId) return 'grant.self'
  if (!input.actorIsOwner) return 'grant.not-owner'
  if (input.expiresAtMs !== null && input.expiresAtMs <= input.nowMs) return 'grant.ended'
  return null
}

/** The new end for an extension: never sooner than the current end, never beyond ninety days out. */
export function extendedEnd(input: {
  currentEndMs: number | null
  requestedEndMs: number
  nowMs: number
}): number {
  const ceiling = input.nowMs + GRANT_MAX_MS
  const floor = input.currentEndMs ?? input.nowMs
  return Math.min(Math.max(input.requestedEndMs, floor), ceiling)
}

/** Ending a grant drops live connections, which the client does on seeing the change. */
export const ENDED_GRACE_MS = 5 * 1000

export function endGrant(input: {
  principalId: string
  actorId: string
  oldEndMs: number | null
  nowMs: number
}): GrantChange {
  return {
    kind: 'ended',
    principalId: input.principalId,
    actorId: input.actorId,
    oldEndMs: input.oldEndMs,
    newEndMs: input.nowMs,
    atMs: input.nowMs,
  }
}

export function extendGrant(input: {
  principalId: string
  actorId: string
  oldEndMs: number | null
  requestedEndMs: number
  nowMs: number
}): GrantChange {
  return {
    kind: 'extended',
    principalId: input.principalId,
    actorId: input.actorId,
    oldEndMs: input.oldEndMs,
    newEndMs: extendedEnd({
      currentEndMs: input.oldEndMs,
      requestedEndMs: input.requestedEndMs,
      nowMs: input.nowMs,
    }),
    atMs: input.nowMs,
  }
}
