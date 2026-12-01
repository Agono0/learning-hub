/**
 * When the device runs out of room (ENC-410 and ENC-419). Pure policy: the free space floor
 * checked before a write, the needs space state, and the limits the vault states about
 * itself. Nothing here deletes anything, and nothing here reads the disk.
 */

const MEGABYTE = 1024 * 1024

export type SpaceDenial = 'below_floor'

export type Verdict<T> = { ok: true; value: T } | { ok: false; denial: SpaceDenial }

const ok = <T>(value: T): Verdict<T> => ({ ok: true, value })
const no = <T = never>(denial: SpaceDenial): Verdict<T> => ({ ok: false, denial })

/** ENC-410 rule 1: a write that would leave less than this behind is refused before it starts. */
export const VAULT_STORAGE_FLOOR_BYTES = 64 * MEGABYTE

/** ENC-410 rule 3: the floor stays a proposal until measured against the largest item. */
export const FLOOR_IS_PROPOSAL = true

/** ENC-410 rule 5: the floor counts the store, the queue and the history together. */
export const FLOOR_COUNTED_STORES = ['encrypted-store', 'write-queue', 'version-history'] as const

export interface SpaceFacts {
  /** The platform's free space report, which can be stale (rule 4). */
  freeBytes: number
  /** What the write will add. */
  writeBytes: number
}

/**
 * ENC-410 rule 2: the check happens before the write, so a write never fails halfway for
 * space. Rule 4: a stale report still leaves the failure path to handle the real case.
 */
export function spaceForWrite(facts: SpaceFacts): Verdict<true> {
  const after = facts.freeBytes - facts.writeBytes
  return after >= VAULT_STORAGE_FLOOR_BYTES ? ok(true) : no('below_floor')
}

export interface NeedsSpace {
  template: 'vault.space.needs-space'
  megabytesNeeded: number
}

/** ENC-410 rule 6: the state names how many megabytes are needed, so the person can act. */
export function needsSpaceState(freeBytes: number): NeedsSpace | null {
  if (freeBytes >= VAULT_STORAGE_FLOOR_BYTES) return null
  const needed = Math.ceil((VAULT_STORAGE_FLOOR_BYTES - freeBytes) / MEGABYTE)
  return { template: 'vault.space.needs-space', megabytesNeeded: needed }
}

/** ENC-410 rule 7: nothing is deleted automatically to make room. */
export function mayAutoDelete(): false {
  return false
}

/** ENC-419 rule 2: a write can still fail after passing the check, and that path exists. */
export function staleReadingHandled(): true {
  return true
}

export type SpaceLimit =
  | 'unsaved-text-lives-on-screen'
  | 'free-space-report-can-be-stale'
  | 'cannot-free-another-app'
  | 'platform-storage-fault'
  | 'dropped-version-stays-dropped'
  | 'remote-only-items-need-room'
  | 'security-wins'

/** ENC-419: the seven limits the usage view help states. */
export const SPACE_LIMITS: readonly SpaceLimit[] = [
  'unsaved-text-lives-on-screen',
  'free-space-report-can-be-stale',
  'cannot-free-another-app',
  'platform-storage-fault',
  'dropped-version-stays-dropped',
  'remote-only-items-need-room',
  'security-wins',
]

/** ENC-419 rule 3: the vault never suggests deleting another app's data. */
export function suggestsDeletingOtherApps(): false {
  return false
}

/** ENC-419 rule 7: saving space never weakens encryption, so the security rule wins. */
export function spaceResolvesForSecurity(): 'security' {
  return 'security'
}
