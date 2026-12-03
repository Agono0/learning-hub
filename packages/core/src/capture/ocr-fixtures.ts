/**
 * The OCR fixtures and what counts as passing (spec 17.05, OCR-002).
 *
 * A printed clean scan has to match exactly. A photo is measured as a character error rate under a
 * stated threshold. Handwriting is its own class with no threshold yet: the result is reported and
 * not gated, because a number nobody measured is not a gate. A failing fixture names itself and the
 * first character position that differs.
 */

export const OCR_PHOTO_CER_LIMIT = 0.05

export type FixtureKind = 'printed' | 'photo' | 'handwriting'

/** Handwriting is not gated until it has been measured (rule 2). */
export function gated(kind: FixtureKind): boolean {
  return kind !== 'handwriting'
}

/** Levenshtein distance over characters, which is what the character error rate needs. */
export function editDistance(expected: string, actual: string): number {
  const rows = expected.length + 1
  const cols = actual.length + 1
  const table: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0))
  for (let i = 0; i < rows; i += 1) table[i][0] = i
  for (let j = 0; j < cols; j += 1) table[0][j] = j
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = expected[i - 1] === actual[j - 1] ? 0 : 1
      table[i][j] = Math.min(table[i - 1][j] + 1, table[i][j - 1] + 1, table[i - 1][j - 1] + cost)
    }
  }
  return table[rows - 1][cols - 1]
}

/** Character error rate against the expected length. */
export function characterErrorRate(expected: string, actual: string): number {
  if (expected.length === 0) return actual.length === 0 ? 0 : 1
  return editDistance(expected, actual) / expected.length
}

/** The first position where the two differ, which is what a failing fixture reports (rule 5). */
export function firstError(
  expected: string,
  actual: string,
): { index: number; expected: string | null; actual: string | null } | null {
  const limit = Math.max(expected.length, actual.length)
  for (let i = 0; i < limit; i += 1) {
    const a = expected[i] ?? null
    const b = actual[i] ?? null
    if (a !== b) return { index: i, expected: a, actual: b }
  }
  return null
}

/** Compare one fixture: exact for printed, the stated rate for a photo, reported only for handwriting. */
export function compareFixture(
  kind: FixtureKind,
  expected: string,
  actual: string,
): { pass: boolean; gated: boolean; cer: number; firstError: { index: number } | null } {
  const cer = characterErrorRate(expected, actual)
  const error = firstError(expected, actual)
  const isGated = gated(kind)
  if (!isGated) return { pass: true, gated: false, cer, firstError: error }
  if (kind === 'printed') return { pass: cer === 0, gated: true, cer, firstError: error }
  return { pass: cer <= OCR_PHOTO_CER_LIMIT, gated: true, cer, firstError: error }
}

/** A fixture set is versioned, and a change to it is a reviewable diff (rule 4). */
export function fixtureSetVersion(fixtures: { name: string; expected: string }[]): {
  version: string
  names: string[]
} {
  const names = fixtures.map((fixture) => fixture.name).sort()
  let hash = 0
  for (const fixture of fixtures) {
    for (const character of fixture.expected) hash = (hash * 31 + character.charCodeAt(0)) | 0
  }
  return { version: `ocr-${names.length}-${(hash >>> 0).toString(16)}`, names }
}
