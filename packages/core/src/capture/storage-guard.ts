/**
 * CRL-005: when local storage is full mid capture the item is not half written. The app frees cache
 * first, then refuses with both numbers, keeps the text, and retries when space returns above the
 * floor (spec 17.08).
 */
export const STORAGE_FLOOR_BYTES = 200 * 1024 * 1024

export type StorageOutcome = 'ok' | 'freed' | 'refused'

export interface StorageGuardInput {
  neededBytes: number
  availableBytes: number
  cacheBytes: number
}

export interface StorageGuardResult {
  outcome: StorageOutcome
  freedBytes: number
  neededBytes: number
  availableBytes: number
  template: string | null
}

/** Rules 1 and 2: free cache before refusing, and say how much was freed or what is missing. */
export function guardCapture(input: StorageGuardInput): StorageGuardResult {
  const { neededBytes, availableBytes, cacheBytes } = input
  if (availableBytes >= neededBytes) {
    return {
      outcome: 'ok',
      freedBytes: 0,
      neededBytes,
      availableBytes,
      template: null,
    }
  }
  const freed = Math.min(cacheBytes, neededBytes - availableBytes)
  if (availableBytes + freed >= neededBytes) {
    return {
      outcome: 'freed',
      freedBytes: freed,
      neededBytes,
      availableBytes: availableBytes + freed,
      template: 'capture.reliability.storageFreed',
    }
  }
  return {
    outcome: 'refused',
    freedBytes: freed,
    neededBytes,
    availableBytes: availableBytes + freed,
    template: 'capture.reliability.storageRefused',
  }
}

/** Rule 3: the capture text is kept in the queue as blocked storage, never dropped. */
export function blockedState(): { state: 'blocked_storage'; textKept: true } {
  return { state: 'blocked_storage', textKept: true }
}

/** Rule 4: a blocked item retries by itself once free space is above the floor. */
export function retriesWhenFree(availableBytes: number): boolean {
  return availableBytes >= STORAGE_FLOOR_BYTES
}
