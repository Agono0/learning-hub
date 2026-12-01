/**
 * CRL-001: every capture request carries a client generated input id, and a repeat of it returns the
 * existing item instead of creating a second one (spec 17.08).
 */
export const IDEMPOTENCY_TTL_DAYS = 30

const DAY_MS = 24 * 60 * 60 * 1000
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export interface IdempotencyRecord {
  inputId: string
  itemId: string
  contentHash: string
  createdAt: number
}

/** A 26 character Crockford base32 id with the time first, so ids sort by capture time (rule 1). */
export function inputId(createdAt: number, entropy: string): string {
  let time = ''
  let left = Math.max(0, Math.floor(createdAt))
  for (let i = 0; i < 10; i += 1) {
    time = CROCKFORD[left % 32] + time
    left = Math.floor(left / 32)
  }
  const tail = entropy
    .replace(/[^0-9a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 16)
  return (time + tail.padEnd(16, '0')).slice(0, 26)
}

export function isInputId(value: string): boolean {
  return /^[0-9A-HJKMNP-TV-Z]{26}$/.test(value)
}

/** Rule 4: the idempotency record lives 30 days and then stops answering repeats. */
export function recordExpiry(createdAt: number): number {
  return createdAt + IDEMPOTENCY_TTL_DAYS * DAY_MS
}

export function isExpired(record: IdempotencyRecord, now: number): boolean {
  return now >= recordExpiry(record.createdAt)
}

export type RepeatOutcome = 'created' | 'repeated' | 'conflict'

/**
 * Rules 2 and 3: the same content under the same id returns the item; different content under the
 * same id is a 409 so the client generates a new id.
 */
export function repeatOutcome(
  record: IdempotencyRecord | null,
  incomingHash: string,
  now: number,
): { outcome: RepeatOutcome; itemId: string | null; status: number } {
  if (record === null || isExpired(record, now)) {
    return { outcome: 'created', itemId: null, status: 201 }
  }
  if (record.contentHash === incomingHash) {
    return { outcome: 'repeated', itemId: record.itemId, status: 200 }
  }
  return { outcome: 'conflict', itemId: null, status: 409 }
}

/** Rule 5: a retry after a timeout reuses the id it was given, never a fresh one. */
export function retryId(previousId: string | null, createdAt: number, entropy: string): string {
  return previousId !== null && isInputId(previousId) ? previousId : inputId(createdAt, entropy)
}
