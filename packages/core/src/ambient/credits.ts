/**
 * Original assets and the credits file (AMB-950).
 *
 * Every bundled image, texture and font ships with one row: path, hash, license,
 * author, source and the date it was added. The license allowlist is short on
 * purpose (CC0, CC BY 4.0, CC BY-SA 4.0, public domain, original work), a file
 * that is not listed fails the check, a hash that does not match fails it, and so
 * does a row pointing at a file that is gone.
 *
 * The check is a pure function so the build script and any test agree on what a
 * pass means; the script itself only walks the folder and hashes files.
 */

/** The licenses a bundled asset may carry (rule 2). */
export const ALLOWED_LICENSES = [
  'CC0-1.0',
  'CC-BY-4.0',
  'CC-BY-SA-4.0',
  'public-domain',
  'original',
] as const

export type License = (typeof ALLOWED_LICENSES)[number]

export interface CreditRow {
  /** Path relative to the ambient asset folder. */
  path: string
  /** Content hash of the shipped file. */
  hash: string
  license: License | string
  author: string
  source: string
  /** ISO date the asset was added. */
  addedAt: string
  /** For a derived asset: the hash of the asset it came from (rule 5). */
  derivedFrom?: string
  /** For a derived asset: what was done to it. */
  transformation?: string
}

export interface AssetFile {
  path: string
  hash: string
}

export type CreditErrorKind =
  | 'missing-row'
  | 'hash-mismatch'
  | 'license-not-allowed'
  | 'row-without-file'
  | 'derived-parent-missing'
  | 'incomplete-row'

export interface CreditError {
  kind: CreditErrorKind
  path: string
}

/** True when the license may ship (rule 4). */
export function licenseAllowed(license: string): boolean {
  return (ALLOWED_LICENSES as readonly string[]).includes(license)
}

/**
 * The full check: every file has a row with a matching hash, every row has a
 * file, every license is allowed and every derived asset names a parent that is
 * itself credited.
 */
export function verifyCredits(
  rows: readonly CreditRow[],
  files: readonly AssetFile[],
): { ok: boolean; errors: CreditError[] } {
  const errors: CreditError[] = []
  const byPath = new Map(rows.map((row) => [row.path, row]))
  const fileByPath = new Map(files.map((file) => [file.path, file]))

  for (const file of files) {
    const row = byPath.get(file.path)
    if (!row) {
      errors.push({ kind: 'missing-row', path: file.path })
      continue
    }
    if (row.hash !== file.hash) errors.push({ kind: 'hash-mismatch', path: file.path })
  }

  const hashes = new Set(rows.map((row) => row.hash))
  for (const row of rows) {
    if (!fileByPath.has(row.path)) errors.push({ kind: 'row-without-file', path: row.path })
    if (!licenseAllowed(row.license)) {
      errors.push({ kind: 'license-not-allowed', path: row.path })
    }
    if (!row.author.trim() || !row.source.trim() || !row.addedAt.trim()) {
      errors.push({ kind: 'incomplete-row', path: row.path })
    }
    if (row.derivedFrom !== undefined && !hashes.has(row.derivedFrom)) {
      errors.push({ kind: 'derived-parent-missing', path: row.path })
    }
  }

  return { ok: errors.length === 0, errors }
}

/** Where the credits are shown in the app (rule 6). */
export function creditsLocation(): { settings: 'about'; shipped: true } {
  return { settings: 'about', shipped: true }
}
