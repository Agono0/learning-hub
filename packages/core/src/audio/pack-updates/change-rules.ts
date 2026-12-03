/**
 * What a pack update may and may not change (AMB-3802).
 *
 * An update may refresh sound, artwork, labels and timing inside the declared
 * ranges. It may not quietly become a different kind of pack, change its
 * licence or its author, or get louder. A refusal names the rule that refused
 * it, because a publisher who cannot see which rule bit will resubmit blind.
 */

export const ALLOWED_CHANGE_KINDS = ['audio', 'artwork', 'labels', 'timing'] as const
export type AllowedChangeKind = (typeof ALLOWED_CHANGE_KINDS)[number]

export type ChangeRefusal =
  | 'kind_changed'
  | 'data_kinds_changed'
  | 'license_changed'
  | 'author_changed'
  | 'peak_volume_raised'
  | 'sudden_sound_added'
  | 'structure_changed_needs_new_submission'

export interface PackVersionDiff {
  changed: readonly string[]
  kindBefore: string
  kindAfter: string
  dataKindsBefore: readonly string[]
  dataKindsAfter: readonly string[]
  licenseBefore: string
  licenseAfter: string
  authorBefore: string
  authorAfter: string
  peakDbBefore: number
  peakDbAfter: number
  addsSuddenSound: boolean
  structuralChange: boolean
}

export interface ChangeVerdict {
  allowed: boolean
  /** Every refusal, in the order the rules are written, never only the first. */
  refusals: ChangeRefusal[]
  /** Changes that are inside the allowed set, for the change note. */
  allowedChanges: AllowedChangeKind[]
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && [...a].sort().join('\u0000') === [...b].sort().join('\u0000')

/** Applies the rules in order and returns all refusals, not just the first. */
export function reviewChange(diff: PackVersionDiff): ChangeVerdict {
  const refusals: ChangeRefusal[] = []
  if (diff.kindBefore !== diff.kindAfter) refusals.push('kind_changed')
  if (!sameSet(diff.dataKindsBefore, diff.dataKindsAfter)) refusals.push('data_kinds_changed')
  if (diff.licenseBefore !== diff.licenseAfter) refusals.push('license_changed')
  if (diff.authorBefore !== diff.authorAfter) refusals.push('author_changed')
  if (diff.peakDbAfter > diff.peakDbBefore) refusals.push('peak_volume_raised')
  if (diff.addsSuddenSound) refusals.push('sudden_sound_added')
  if (diff.structuralChange) refusals.push('structure_changed_needs_new_submission')
  const allowedChanges = ALLOWED_CHANGE_KINDS.filter((kind) => diff.changed.includes(kind))
  return { allowed: refusals.length === 0, refusals, allowedChanges }
}

/**
 * A refused update leaves the previous version installed (rule 5). Named as a
 * function rather than left implicit, because the caller that applies updates
 * is the one place a refusal could otherwise swap files anyway.
 */
export function versionAfterRefusal(installedVersion: number): number {
  return installedVersion
}

/** The one line change note shown in the details (rule 6). */
export function changeNote(diff: PackVersionDiff): string | null {
  const verdict = reviewChange(diff)
  if (verdict.allowedChanges.length === 0) return null
  return verdict.allowedChanges.join(', ')
}
