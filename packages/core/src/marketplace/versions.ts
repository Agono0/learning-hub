/**
 * Versions, pinning, updates and remixing (MKT-024).
 *
 * AS BUILT: install state, the update diff and kept versions stay in marketplace/install.ts, licence
 * provenance and the local duplicate offer in online/license.ts. This module adds the three rules
 * those do not hold: a pin that silences an update, an update that never applies without consent,
 * and a remix that respects an all-rights licence and carries its credit.
 */

import {
  offerLocalDuplicate,
  provenanceProblem,
  type License,
  type Origin,
} from '../online/license'

export interface VersionPin {
  listingId: string
  version: number
}

/** A pin is one row per item; pinning again replaces the earlier version. */
export function pinVersion(
  pins: readonly VersionPin[],
  listingId: string,
  version: number,
): VersionPin[] {
  const rest = pins.filter((pin) => pin.listingId !== listingId)
  return [...rest, { listingId, version }].sort((a, b) => a.listingId.localeCompare(b.listingId))
}

export function pinnedVersion(pins: readonly VersionPin[], listingId: string): number | null {
  return pins.find((pin) => pin.listingId === listingId)?.version ?? null
}

export function unpin(pins: readonly VersionPin[], listingId: string): VersionPin[] {
  return pins.filter((pin) => pin.listingId !== listingId)
}

export type UpdateReason = 'available' | 'pinned' | 'current' | 'edited_locally' | 'newer_app'

export interface UpdateState {
  /** True only when the update can be applied now, with the user's consent. */
  available: boolean
  reason: UpdateReason
}

/**
 * MKT-024 acceptance: an update is offered, never applied silently, and a pin holds it back until
 * the user unpins. An edited local copy is offered as a new design instead of overwriting the edit.
 */
export function updateState(input: {
  remoteVersion: number
  installedVersion: number | null
  pinnedTo?: number | null
  editedLocally?: boolean
  appSupportsVersion?: boolean
}): UpdateState {
  if (input.installedVersion === null) return { available: false, reason: 'current' }
  if (input.appSupportsVersion === false) return { available: false, reason: 'newer_app' }
  if (input.pinnedTo !== null && input.pinnedTo !== undefined) {
    return input.remoteVersion > input.pinnedTo
      ? { available: false, reason: 'pinned' }
      : { available: false, reason: 'current' }
  }
  if (input.remoteVersion <= input.installedVersion) return { available: false, reason: 'current' }
  if (input.editedLocally) return { available: false, reason: 'edited_locally' }
  return { available: true, reason: 'available' }
}

export interface ApplyUpdate {
  applied: boolean
  /** Present when the update waits for consent, so the UI can show the diff and the buttons. */
  needsConsent: boolean
}

/** MKT-024 acceptance: the same call with and without consent, so silence can never apply a change. */
export function applyUpdate(consented: boolean): ApplyUpdate {
  return { applied: consented, needsConsent: !consented }
}

export type RemixRefusal =
  'all_rights_reserved' | 'own_item' | 'missing_origin' | 'more_restrictive'

export interface RemixInput {
  /** The licence the remix will carry. */
  license: License
  /** The user authored the item being remixed on this device. */
  ownItem: boolean
  /** The item it came from, as published. */
  origin: Origin | null
}

export type RemixResult =
  | { allowed: true; derivedFrom: Origin; license: License }
  | { allowed: false; reason: RemixRefusal }

/**
 * MKT-024.3: an all-rights item cannot be remixed or republished, a remix may not restrict the
 * licence further than its origin, and the origin is carried so the credit can be shown.
 */
export function remix(input: RemixInput): RemixResult {
  if (input.ownItem) return { allowed: false, reason: 'own_item' }
  if (!input.origin) return { allowed: false, reason: 'missing_origin' }
  if (input.origin.license === 'ARR') return { allowed: false, reason: 'all_rights_reserved' }
  const problem = provenanceProblem({ license: input.license, derivedFrom: input.origin })
  if (problem === 'origin_not_remixable') return { allowed: false, reason: 'all_rights_reserved' }
  if (problem === 'more_restrictive') return { allowed: false, reason: 'more_restrictive' }
  if (problem) return { allowed: false, reason: 'missing_origin' }
  return { allowed: true, derivedFrom: input.origin, license: input.license }
}

/** A duplicate of the user's own item is local and needs no credit; a licensed item does. */
export function duplicateRoute(license: License): 'local_copy' | 'remix_with_credit' {
  return offerLocalDuplicate(license) ? 'local_copy' : 'remix_with_credit'
}
