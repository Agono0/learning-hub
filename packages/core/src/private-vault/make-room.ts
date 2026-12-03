/**
 * Making room without losing data (ENC-412). Pure policy: four reductions ordered by what
 * costs the person least, each with its estimate, and none of them happening unasked.
 */

export type MakeRoomOption =
  | 'clear-decrypted-cache'
  | 'drop-old-versions'
  | 'drop-bodies-unopened-90-days'
  | 'metadata-only-copy'

/** ENC-412 rule 1: the order offered, cheapest to the person first. */
export const MAKE_ROOM_ORDER: readonly MakeRoomOption[] = [
  'clear-decrypted-cache',
  'drop-old-versions',
  'drop-bodies-unopened-90-days',
  'metadata-only-copy',
]

export interface MakeRoomEstimate {
  option: MakeRoomOption
  freesBytes: number
  /** ENC-412 rule 2: each option states its estimate before the person chooses. */
  template: string
}

export interface MakeRoomPlan {
  steps: MakeRoomEstimate[]
  /** ENC-412 rule 3: nothing happens until the person confirms. */
  requiresConfirmation: true
  estimatedFreesBytes: number
}

/** The plan for the options the person chose, in the fixed order, with nothing applied. */
export function makeRoomPlan(
  estimates: readonly MakeRoomEstimate[],
  chosen: readonly MakeRoomOption[],
): MakeRoomPlan {
  const steps = MAKE_ROOM_ORDER.filter((option) => chosen.includes(option))
    .map((option) => estimates.find((e) => e.option === option))
    .filter((e): e is MakeRoomEstimate => e !== undefined)
  return {
    steps,
    requiresConfirmation: true,
    estimatedFreesBytes: steps.reduce((sum, step) => sum + step.freesBytes, 0),
  }
}

/** ENC-412 rule 4: a dropped body leaves the item listed and marked remote only. */
export function afterDropBody(): { itemListed: true; markedRemoteOnly: true } {
  return { itemListed: true, markedRemoteOnly: true }
}

/** ENC-412 rule 5: dropping versions respects pins and legal holds. */
export function dropRespectsPinsAndHolds(pinnedOrHeld: number): {
  droppable: false
  count: number
} {
  return { droppable: false, count: Math.max(0, pinnedOrHeld) }
}

/** ENC-412 rule 6: deleting an item is never offered as a space remedy. */
export function offersItemDeletion(): false {
  return false
}

/** ENC-412 rule 7: the space actually freed is reported back. */
export function reportFreed(
  option: MakeRoomOption,
  freedBytes: number,
): {
  template: string
  option: MakeRoomOption
  freedBytes: number
} {
  return { template: 'vault.space.freed', option, freedBytes: Math.max(0, freedBytes) }
}
