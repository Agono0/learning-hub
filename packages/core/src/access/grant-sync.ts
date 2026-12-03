/**
 * Grant expiry across devices (spec 09 COL-1174). The server clock decides: a device whose clock is
 * wrong still loses access, and an offline device that comes back after the end finds the grant
 * lapsed on its next request. Edits it never sent are kept but flagged rejected, so nothing
 * disappears without the member seeing why.
 */
export const GRANT_EXPIRED_CODE = 'grant_expired'

export interface GrantAccessDecision {
  active: boolean
  /** Set when the grant lapsed, so the client can show the reason and stop retrying. */
  code: typeof GRANT_EXPIRED_CODE | null
}

/**
 * Access from the server's clock alone. `deviceNowMs` is accepted so a caller can see the gap in a
 * log, but it never decides.
 */
export function grantAccess(input: {
  expiresAtMs: number | null
  serverNowMs: number
  deviceNowMs?: number
}): GrantAccessDecision {
  if (input.expiresAtMs === null) return { active: true, code: null }
  if (input.expiresAtMs > input.serverNowMs) return { active: true, code: null }
  return { active: false, code: GRANT_EXPIRED_CODE }
}

export interface QueuedEdit {
  id: string
  pageId: string
  atMs: number
}

export interface RejectedEdit extends QueuedEdit {
  rejected: true
  reason: typeof GRANT_EXPIRED_CODE
}

/**
 * Edits made on a device that was offline when the grant lapsed. Everything made before the end is
 * rejected rather than silently dropped: the member can copy it out.
 */
export function rejectEditsAfterExpiry(
  edits: readonly QueuedEdit[],
  expiresAtMs: number | null,
): RejectedEdit[] {
  if (expiresAtMs === null) return []
  return edits
    .filter((edit) => edit.atMs >= expiresAtMs)
    .map((edit) => ({ ...edit, rejected: true as const, reason: GRANT_EXPIRED_CODE }))
}
