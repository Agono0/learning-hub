/**
 * Import failures and recovery for a design file, string or link (MKT-305).
 *
 * AS BUILT: decoding, the size caps, the checksum and the shared validator stay in
 * design-systems/share.ts and design-systems/schema.ts, and the contrast gate in
 * design-systems/pairs.ts. This module names the failure classes, gives each one a next step, and
 * holds the two rules that matter after a failure: import is atomic, and a design with a missing
 * font lands as a draft that cannot be activated.
 */

export const IMPORT_ERRORS = [
  'unreadable',
  'wrong_version',
  'schema',
  'too_large',
  'contrast',
  'missing_font',
  'missing_asset',
] as const
export type ImportErrorClass = (typeof IMPORT_ERRORS)[number]

/** One next step per class, as a translation key so the dialog stays localized. */
export const NEXT_STEP_KEY: Readonly<Record<ImportErrorClass, string>> = {
  unreadable: 'design.import.nextStep.unreadable',
  wrong_version: 'design.import.nextStep.wrongVersion',
  schema: 'design.import.nextStep.schema',
  too_large: 'design.import.nextStep.tooLarge',
  contrast: 'design.import.nextStep.contrast',
  missing_font: 'design.import.nextStep.missingFont',
  missing_asset: 'design.import.nextStep.missingAsset',
}

export interface ImportFailure {
  errorClass: ImportErrorClass
  nextStepKey: string
  /** Field path for a schema failure, so the dialog can point at it. */
  path: string | null
}

export interface ImportInput {
  readable: boolean
  /** Document version found in the payload, when it could be read at all. */
  version: number | null
  supportedVersions: readonly number[]
  bytes: number
  maxBytes: number
  /** Field paths from the shared validator, empty when it passed. */
  issues: readonly { path: string }[]
  failingPairs: readonly string[]
  missingFonts: readonly string[]
  missingAssets: readonly string[]
}

/** The first failure in the order the dialog walks: Validate, Preview, Apply. */
export function classifyImportFailure(input: ImportInput): ImportFailure | null {
  const failure = (errorClass: ImportErrorClass, path: string | null = null): ImportFailure => ({
    errorClass,
    nextStepKey: NEXT_STEP_KEY[errorClass],
    path,
  })
  if (!input.readable) return failure('unreadable')
  if (input.bytes > input.maxBytes) return failure('too_large')
  if (input.version === null || !input.supportedVersions.includes(input.version)) {
    return failure('wrong_version')
  }
  if (input.issues.length > 0) return failure('schema', input.issues[0].path)
  if (input.failingPairs.length > 0) return failure('contrast')
  if (input.missingFonts.length > 0) return failure('missing_font')
  if (input.missingAssets.length > 0) return failure('missing_asset')
  return null
}

export interface ImportOutcome {
  /** Rule 3: nothing is written until validation, contrast and asset checks pass. */
  written: boolean
  failure: ImportFailure | null
}

export function applyImport(failure: ImportFailure | null): ImportOutcome {
  return { written: failure === null, failure }
}

export interface ImportedDraft {
  state: 'draft' | 'ready'
  /** Rule 4: a draft with a fallback font cannot be activated until the font is there. */
  activatable: boolean
  warning: 'missing_font' | null
  fallbackApplied: boolean
}

export function importedDraft(missingFonts: readonly string[]): ImportedDraft {
  if (missingFonts.length === 0) {
    return { state: 'ready', activatable: true, warning: null, fallbackApplied: false }
  }
  return { state: 'draft', activatable: false, warning: 'missing_font', fallbackApplied: true }
}

export interface CopyDetails {
  itemId: string
  version: number | null
  errorClass: ImportErrorClass
  path: string | null
}

/** Rule 6: support details carry the item id and version, never a name, an author or a device. */
export function copyDetails(input: CopyDetails): string {
  return [
    `item=${input.itemId}`,
    `version=${input.version ?? 'unknown'}`,
    `error=${input.errorClass}`,
    `path=${input.path ?? '-'}`,
  ].join('\n')
}

export const PERSONAL_DETAIL_KEYS = [
  'author',
  'email',
  'deviceId',
  'userName',
  'installDate',
] as const

/** Guard for anything a caller tries to append to the copied details. */
export function detailsAreClean(text: string): boolean {
  const lower = text.toLowerCase()
  return !PERSONAL_DETAIL_KEYS.some((key) => lower.includes(key.toLowerCase()))
}

export interface FailureTally {
  /** Fingerprint of the failing payload, so the same file is recognised. */
  fingerprint: string
  count: number
}

/** Rule 7: identical failures are counted locally so a user can see it is the same file. */
export function tallyFailure(
  tallies: readonly FailureTally[],
  fingerprint: string,
): FailureTally[] {
  const found = tallies.find((tally) => tally.fingerprint === fingerprint)
  if (!found) return [...tallies, { fingerprint, count: 1 }]
  return tallies.map((tally) =>
    tally.fingerprint === fingerprint ? { ...tally, count: tally.count + 1 } : tally,
  )
}

export function failureCount(tallies: readonly FailureTally[], fingerprint: string): number {
  return tallies.find((tally) => tally.fingerprint === fingerprint)?.count ?? 0
}
