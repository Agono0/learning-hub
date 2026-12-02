/**
 * What the server can still infer (spec 27.17, ENC-160).
 *
 * Encryption hides content, not the fact that something was written. This module holds the two lists
 * the security note shows, so nobody assumes encryption hides everything: what an observer with full
 * database access can learn (rule 1), and what they cannot (rule 2). Item kinds live inside the
 * ciphertext, so a count by kind is impossible server side (rule 3).
 *
 * Item sizes are not in the learnable list: sealed items stay on this device and are never
 * uploaded, so no server observes a ciphertext length (ENC-161).
 *
 * Rule 5: a change that adds a plaintext column to a vault table needs an entry here first, so
 * `findPlaintextColumns` is what a schema test calls.
 */

/** What an observer with full database access can learn. */
export const LEARNABLE = [
  { field: 'count', key: 'metadata.learn.count' },
  { field: 'times', key: 'metadata.learn.times' },
  { field: 'envelopeVersion', key: 'metadata.learn.envelopeVersion' },
  { field: 'writingDevice', key: 'metadata.learn.writingDevice' },
  { field: 'syncPattern', key: 'metadata.learn.syncPattern' },
] as const

/** What it cannot learn, because it lives inside the ciphertext. */
export const NOT_LEARNABLE = [
  { field: 'titles', key: 'metadata.cannot.titles' },
  { field: 'fieldNames', key: 'metadata.cannot.fieldNames' },
  { field: 'values', key: 'metadata.cannot.values' },
  { field: 'kinds', key: 'metadata.cannot.kinds' },
] as const

/** Column names that would put plaintext where only ciphertext belongs. */
export const PLAINTEXT_COLUMN_NAMES = [
  'title',
  'name',
  'kind',
  'type',
  'value',
  'field_name',
  'body',
  'note',
] as const

/**
 * Rule 5 and rule 6: the columns of a vault table that must not exist. A schema test passes the
 * column names it found and expects nothing back.
 */
export function findPlaintextColumns(columns: readonly string[]): string[] {
  const forbidden = new Set<string>(PLAINTEXT_COLUMN_NAMES)
  return columns.filter((column) => forbidden.has(column.toLowerCase()))
}

/** The message key of the one paragraph the security note shows. */
export const INFERENCE_PARAGRAPH_KEY = 'metadata.paragraph'

/** What the security note screen renders. */
export function metadataPolicy() {
  return {
    learnable: LEARNABLE.map((l) => ({ field: l.field, key: l.key })),
    notLearnable: NOT_LEARNABLE.map((l) => ({ field: l.field, key: l.key })),
    paragraphKey: INFERENCE_PARAGRAPH_KEY,
  }
}
