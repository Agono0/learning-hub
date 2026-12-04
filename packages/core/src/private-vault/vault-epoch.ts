/**
 * The workspace vault epoch (spec 27, ENC-294). A pure model; the rows and the transaction live in
 * `packages/db`.
 *
 * A workspace key is held in wrapped form by named custodians, and every wrap records the epoch it
 * was made under. Removing a person does not re-encrypt anything: it starts a new epoch, deletes the
 * removed person's wraps, and re-wraps the key for everyone who stays. Content written from then on
 * is written under the new epoch, and a wrap from an older epoch cannot open it. That is why the
 * removed person cannot read what was written after they left without a workspace key rotation, which
 * stays a separate, approved decision (`key-rotation.ts`) rather than a side effect of a removal.
 *
 * The honest limits are part of the model, because the removal is cheap and the limits are what make
 * it honest: a person who kept a copy of the key outside the wraps still holds it, and content they
 * could already read stays readable to them.
 */

export type EpochBumpReason = 'member_removed' | 'custodian_removed' | 'rotation'

/** An epoch number is always at least 1, so a workspace that never bumped reads as epoch 1. */
export const FIRST_EPOCH = 1

/** A bump moves forward by one and never back, whatever the caller passes. */
export function nextEpoch(current: number): number {
  return Math.max(FIRST_EPOCH, Math.trunc(current)) + 1
}

export interface EpochWrap {
  custodianId: string
  epoch: number
}

export interface EpochContent {
  epoch: number
}

/**
 * Whether a wrap can open content written under an epoch. A wrap made under the same or a newer
 * epoch opens it; a wrap from before the content was written does not, which is what makes a removal
 * a revocation rather than a bookkeeping entry.
 */
export function wrapCanRead(wrap: EpochWrap, content: EpochContent): boolean {
  return wrap.epoch >= content.epoch
}

export const EPOCH_REMOVAL_LIMITS = [
  'aPersonWhoKeptACopyOfTheKeyOutsideTheWrapsStillHoldsIt',
  'contentTheyCouldAlreadyReadStaysReadableToThem',
  'aDeviceThatNeverConnectsAgainKeepsItsOldWrap',
  'rotatingTheWorkspaceKeyItselfIsASeparateApprovedDecision',
] as const

export function epochRemovalLimits(): readonly string[] {
  return EPOCH_REMOVAL_LIMITS
}
