/**
 * Catalog keys for the words the teaching screens show.
 *
 * The registry, the profiles and the rejected list carry English as data: the API returns them and
 * the tests check them. A screen looks each word up under the key built here first, so an Arabic
 * screen shows Arabic, and falls back to the registry's English only when a key is missing. The
 * English catalog (catalogs/lanes/tch-teaching.ts) repeats the registry text exactly; a test holds
 * the two together, so an edit to one without the other fails CI.
 *
 * Keys are built from ids the registry owns, so a new system or profile needs its keys added to both
 * catalogs before it can show in Arabic. Until then it shows its English, which is the fallback, and
 * the parity test names the missing keys.
 */

export type SystemCopyField = 'label' | 'blurb' | 'changes' | 'evidence' | 'caveat'
export type RejectedCopyField = 'label' | 'reason'
/**
 * A profile field a screen paints. `mechanism` and `notYet` are lists, so their keys carry the
 * paragraph's index: the registry holds several paragraphs under each.
 */
export type ProfileCopyField = 'label' | 'blurb' | 'mechanism' | 'notYet'

export function systemCopyKey(systemId: string, field: SystemCopyField): string {
  return `tch.sys.${systemId}.${field}`
}

export function rejectedCopyKey(approachId: string, field: RejectedCopyField): string {
  return `tch.rejected.${approachId}.${field}`
}

export function profileCopyKey(
  profileId: string,
  field: ProfileCopyField,
  index?: number,
): string {
  const base = `tch.profile.${profileId}.${field}`
  return index === undefined ? base : `${base}.${index}`
}

/**
 * The key for a resolved value that is a word, a yes or no, or nothing set. A number has no key:
 * it is shown as its digits. Returns null for a number.
 */
export function resolvedValueKey(value: unknown): string | null {
  if (value === null || value === undefined) return 'tch.value.unset'
  if (typeof value === 'boolean') return value ? 'tch.value.yes' : 'tch.value.no'
  if (typeof value === 'string') return `tch.value.${value}`
  return null
}

/** Every word key a system carries, for the parity test and for a reader of the catalogs. */
export const SYSTEM_COPY_FIELDS: readonly SystemCopyField[] = [
  'label',
  'blurb',
  'changes',
  'evidence',
  'caveat',
]
