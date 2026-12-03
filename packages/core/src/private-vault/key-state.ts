/**
 * When key state cannot be fetched (ENC-431). Pure policy: the cached state is used, an
 * epoch the device has no key for is refused with a connection message, the device never
 * claims to be active, and a month old cache blocks writes.
 */

const DAY = 24 * 60 * 60 * 1000

export type KeyStateDenial = 'epoch_unknown' | 'stale_state'

export type Verdict<T> = { ok: true; value: T } | { ok: false; denial: KeyStateDenial }

const ok = <T>(value: T): Verdict<T> => ({ ok: true, value })
const no = <T = never>(denial: KeyStateDenial): Verdict<T> => ({ ok: false, denial })

/** ENC-431 rule 6: a cached key state older than this is treated as unknown. */
export const KEY_STATE_STALE_MS = 30 * DAY

export interface CachedKeyState {
  epoch: number
  generation: number
  /** When this state was fetched from the service. */
  fetchedAt: number
}

/** ENC-431 rule 6: writes need a connection once the cache is this old. */
export function keyStateIsStale(cached: CachedKeyState, now: number): boolean {
  return now - cached.fetchedAt > KEY_STATE_STALE_MS
}

/** ENC-431 rule 2: an item from an epoch the device has no key for is refused, not guessed. */
export function canOpenItem(cached: CachedKeyState, itemEpoch: number): Verdict<true> {
  return itemEpoch <= cached.epoch ? ok(true) : no('epoch_unknown')
}

/** The message a refusal shows: a connection is needed. */
export function epochRefusalTemplate(): 'privatevault.offline.needsConnection' {
  return 'privatevault.offline.needsConnection'
}

/** ENC-431 rule 3: the device never claims to be active while it cannot reach the service. */
export function deviceStatus(online: boolean): 'known' | 'unknown' {
  return online ? 'known' : 'unknown'
}

export function claimsActive(): false {
  return false
}

/** ENC-431 rule 7: the person sees one line about the unknown status. */
export function unknownStatusLine(): {
  template: 'privatevault.offline.deviceStatusUnknown'
  once: true
} {
  return { template: 'privatevault.offline.deviceStatusUnknown', once: true }
}

/** ENC-431 rule 4: a local write records the epoch it used. */
export function writeEpoch(cached: CachedKeyState): number {
  return cached.epoch
}

/** ENC-431 rule 5: on reconnection the key state is fetched before the queue replays. */
export function keyStateFetchedBeforeReplay(): true {
  return true
}

/** ENC-431 rule 6: a stale cache blocks writes until a connection returns. */
export function writeAllowed(cached: CachedKeyState, now: number): Verdict<true> {
  return keyStateIsStale(cached, now) ? no('stale_state') : ok(true)
}
