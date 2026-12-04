/**
 * The check that turns an erase record into proof (spec 27, ENC-1210 rule 3, ENC-1204).
 *
 * A row in the shred log used to be a sentence: it said the key was destroyed and when. Anyone who
 * could write the database could write that sentence. Here the row carries the plan that ran, the
 * rows each step changed, and a digest over all of it chained to the row before. Checking a record
 * means recomputing the digest from the fields as stored and comparing, and checking that each row
 * links to the one before it, so an edited or deleted row breaks the chain at that point instead of
 * quietly changing history.
 *
 * What the check cannot do is prove absence: a row that verifies says what happened here, and
 * nothing about a copy of the key made earlier or on another device. `shredNotice` says that to the
 * person in the same words the dialog shows.
 */
import { createHash } from 'node:crypto'

export interface ShredStepRecord {
  kind: 'key' | 'ciphertext'
  name: string
  /** Rows this step changed: key rows destroyed, or ciphertext rows deleted. */
  rows: number
}

/** The fields a record's digest covers, in the order it covers them. */
export interface ShredRecordFields {
  scope: string
  at: string
  result: 'done' | 'failed'
  failedStep: string | null
  vaultId: string | null
  vaultName: string | null
  steps: ShredStepRecord[]
}

/** The value the first digested row links back to, so a chain has no loose end. */
export const SHRED_GENESIS = 'genesis'

export function shredRecordDigest(fields: ShredRecordFields, prevDigest: string | null): string {
  // A fixed array rather than an object: key order in JSON is not part of the contract, and a
  // digest that depends on it would break the first time a column is reordered.
  const canonical = JSON.stringify([
    fields.scope,
    fields.at,
    fields.result,
    fields.failedStep,
    fields.vaultId,
    fields.vaultName,
    fields.steps.map((step) => [step.kind, step.name, step.rows]),
    prevDigest ?? SHRED_GENESIS,
  ])
  return createHash('sha256').update(canonical).digest('hex')
}

export interface ShredChainRow {
  id: number
  fields: ShredRecordFields
  digest: string | null
  prevDigest: string | null
}

export interface ShredChainCheck {
  valid: boolean
  /** Rows whose digest was recomputed and matched. */
  checked: number
  /** The id of the first row that does not match, or null when every row does. */
  brokenAt: number | null
  /** Rows written before the digest columns existed. They carry no proof either way. */
  unproven: number
}

/** Walk the log in id order and recompute every digest, including the links between rows. */
export function verifyShredChain(rows: readonly ShredChainRow[]): ShredChainCheck {
  let checked = 0
  let unproven = 0
  let previous: string | null = null
  for (const row of rows) {
    if (row.digest === null) {
      unproven += 1
      continue
    }
    if (previous !== null && row.prevDigest !== previous) {
      return { valid: false, checked, brokenAt: row.id, unproven }
    }
    if (shredRecordDigest(row.fields, row.prevDigest) !== row.digest) {
      return { valid: false, checked, brokenAt: row.id, unproven }
    }
    checked += 1
    previous = row.digest
  }
  return { valid: true, checked, brokenAt: null, unproven }
}

/** The first 12 characters of a digest, for the line the screen shows. */
export function shortDigest(digest: string | null): string | null {
  return digest === null ? null : digest.slice(0, 12)
}

/** Parse a row's stored `steps` column. A row written before 615 has none. */
export function parseShredSteps(raw: string | null): ShredStepRecord[] {
  if (raw === null || raw.trim() === '') return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((step): step is ShredStepRecord => {
        if (typeof step !== 'object' || step === null) return false
        const s = step as Partial<ShredStepRecord>
        return (
          (s.kind === 'key' || s.kind === 'ciphertext') &&
          typeof s.name === 'string' &&
          typeof s.rows === 'number'
        )
      })
      .map((step) => ({ kind: step.kind, name: step.name, rows: step.rows }))
  } catch {
    return []
  }
}
