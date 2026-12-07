/**
 * The workspace vault epoch (spec 27, ENC-294). A pure model; the rows and the transaction live in
 * `packages/db`.
 *
 * What this is: a record. An epoch row says a removal moved the number, who moved it and when; content
 * rows carry the epoch they were written under; a wrap row says a device reported since. Removing a
 * person deletes their wraps and moves everyone who stays onto the new epoch, and nothing is
 * re-encrypted.
 *
 * What this is not: encryption of workspace content. No workspace key is ever created in this tree
 * (`workspace-key.ts` holds the ceremony's state machine, does no cryptography and has no caller), so
 * no wrap opens or refuses workspace content. Pages, blocks, canvases and attachments are stored in
 * plain text and read by every member the route's capability check admits. The bytes a device reports
 * as its wrap are its private vault's wrapped key (`apps/web/src/lib/vault-epoch-reporter.ts`), which
 * opens that device's own sealed items and nothing in the workspace tables. Revocation today is
 * authorization: a removal revokes the person's sessions and deletes their page grants in the same
 * transaction as the epoch bump (`packages/db/src/repos/workspace-admin.ts`).
 *
 * The rules below are what the rows obey, and the limits are what keeps a screen honest about them: an
 * epoch never moves back, a wrap made under an older epoch is behind content written after it, and a
 * device that never reports keeps the epoch it last sent.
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

/**
 * The one code a read refuses with when the wrap it holds is older than the content it was asked to
 * open. It is a code rather than a sentence so a screen can say which of the two things happened: a
 * locked vault, or a wrap that has not caught up with the epoch in force.
 */
export const WRAP_OLDER_THAN_CONTENT = 'wrap_older_than_content' as const

export type EpochReadDecision =
  { allowed: true } | { allowed: false; code: typeof WRAP_OLDER_THAN_CONTENT }

/** The same rule as `wrapCanRead`, with the refusal carrying its own code for the caller. */
export function readableAtEpoch(wrapEpoch: number, contentEpoch: number): EpochReadDecision {
  return wrapEpoch >= contentEpoch
    ? { allowed: true }
    : { allowed: false, code: WRAP_OLDER_THAN_CONTENT }
}

export function readableByWrap(wrap: EpochWrap, content: EpochContent): EpochReadDecision {
  return readableAtEpoch(wrap.epoch, content.epoch)
}

/**
 * What a device's wrap is written at when the device unlocks the vault: the epoch in force, and not
 * pending, because a device that opened its wrap has just proved it holds the key (ENC-292 rule 5,
 * ENC-293 rule 3). A wrap added for a custodian who has not opened it yet stays pending instead.
 */
export function wrapAtUnlock(input: { custodianId: string; deviceId: string; epoch: number }): {
  custodianId: string
  deviceId: string
  epoch: number
  pending: false
} {
  return {
    custodianId: input.custodianId,
    deviceId: input.deviceId,
    epoch: Math.max(FIRST_EPOCH, Math.trunc(input.epoch)),
    pending: false,
  }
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

// ---------------------------------------------------------------------------------------------
// What the owner's screen reads (ENC-294, D2)
// ---------------------------------------------------------------------------------------------

/** One epoch bump, as the store holds it. */
export interface EpochRow {
  epoch: number
  previousEpoch: number | null
  reason: string
  at: string
  subjectId: string | null
}

/** One stored wrap, as the store holds it. */
export interface WrapRow {
  custodianId: string
  deviceId: string
  epoch: number
  pending: boolean
}

/** How much content sits under one epoch. Counts only: no title, no kind, no size of any item. */
export interface ContentEpochCount {
  epoch: number
  rows: number
}

export interface EpochDeviceView {
  deviceId: string
  /** The newest wrap this device holds. */
  epoch: number
  pending: boolean
  /** True when this device's newest wrap is older than the epoch in force: it has not come back. */
  behind: boolean
}

export interface EpochCustodianView {
  custodianId: string
  devices: EpochDeviceView[]
  /** The newest epoch any of this person's devices holds. */
  newestEpoch: number
  behind: boolean
}

export interface EpochView {
  workspaceId: string
  currentEpoch: number
  /** The newest bump, or null on a workspace that has never bumped. */
  moved: { epoch: number; reason: string; at: string; subjectId: string | null } | null
  epochs: EpochRow[]
  custodians: EpochCustodianView[]
  /** Every device whose wrap is older than the epoch in force. */
  behind: EpochDeviceView[]
  /** Every device whose wrap is still marked pending. */
  pending: EpochDeviceView[]
  contentByEpoch: ContentEpochCount[]
  limits: readonly string[]
}

const byEpoch = (a: { epoch: number }, b: { epoch: number }) => a.epoch - b.epoch

/**
 * The screen's whole payload, built from rows the store read. Nothing here decides access: it states
 * the epoch in force, what moved it, who holds a wrap and at which epoch, and how much content sits
 * under each one, so a person can see whether a removal reached the other devices.
 */
export function epochView(input: {
  workspaceId: string
  epochs: readonly EpochRow[]
  wraps: readonly WrapRow[]
  contentByEpoch?: readonly ContentEpochCount[]
}): EpochView {
  const epochs = [...input.epochs].sort(byEpoch)
  const currentEpoch = epochs.length > 0 ? epochs[epochs.length - 1]!.epoch : FIRST_EPOCH
  const newest = epochs.length > 0 ? epochs[epochs.length - 1]! : null

  // One entry per person and device: the newest wrap that device holds, which is the one that would
  // open anything. Older wraps for the same device are history, not a second device.
  const perDevice = new Map<string, Map<string, { epoch: number; pending: boolean }>>()
  for (const wrap of input.wraps) {
    const devices = perDevice.get(wrap.custodianId) ?? new Map()
    const held = devices.get(wrap.deviceId)
    if (!held || wrap.epoch >= held.epoch)
      devices.set(wrap.deviceId, { epoch: wrap.epoch, pending: wrap.pending })
    perDevice.set(wrap.custodianId, devices)
  }

  const custodians: EpochCustodianView[] = [...perDevice.entries()]
    .map(([custodianId, devices]) => {
      const rows: EpochDeviceView[] = [...devices.entries()]
        .map(([deviceId, held]) => ({
          deviceId,
          epoch: held.epoch,
          pending: held.pending,
          behind: held.epoch < currentEpoch,
        }))
        .sort((a, b) => a.deviceId.localeCompare(b.deviceId))
      const newestEpoch = rows.reduce((top, row) => Math.max(top, row.epoch), FIRST_EPOCH)
      return {
        custodianId,
        devices: rows,
        newestEpoch,
        behind: rows.length > 0 && rows.every((row) => row.behind),
      }
    })
    .sort((a, b) => a.custodianId.localeCompare(b.custodianId))

  const behind = custodians.flatMap((c) => c.devices.filter((d) => d.behind))
  const pending = custodians.flatMap((c) => c.devices.filter((d) => d.pending))

  return {
    workspaceId: input.workspaceId,
    currentEpoch,
    moved: newest
      ? {
          epoch: newest.epoch,
          reason: newest.reason,
          at: newest.at,
          subjectId: newest.subjectId,
        }
      : null,
    epochs,
    custodians,
    behind,
    pending,
    contentByEpoch: [...(input.contentByEpoch ?? [])].sort(byEpoch),
    limits: EPOCH_REMOVAL_LIMITS,
  }
}
