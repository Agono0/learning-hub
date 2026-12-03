/**
 * Built in page status (spec 04.35 PGS-460, PGS-465). Pure. The keys are fixed English words and
 * never renamed; a workspace renames only the labels and the colors, and can define 8 values at
 * most. A chip always carries a word as well as a color, so color never is the only signal.
 */

/** The internal keys of the default values (PGS-460 rule 1). `none` is the absence of a status. */
export const DEFAULT_STATUS_KEYS = ['none', 'draft', 'in-review', 'approved', 'outdated'] as const
export type DefaultStatusKey = (typeof DEFAULT_STATUS_KEYS)[number]

/** Values a workspace can define (PGS-460 rule 3). */
export const MAX_STATUS_VALUES = 8
export const MAX_STATUS_LABEL = 40

/** The color tokens a chip can use; a hex color is never accepted. */
export const STATUS_COLORS = ['neutral', 'sky', 'amber', 'emerald', 'rose', 'violet'] as const
export type StatusColor = (typeof STATUS_COLORS)[number]

export interface StatusValue {
  key: string
  label: string
  color: StatusColor
  position: number
}

/** The default list, labels as catalog keys so they are translated (PGS-460 rule 8: Arabic keeps English keys). */
export const DEFAULT_STATUSES: readonly Omit<StatusValue, 'label'>[] = [
  { key: 'none', color: 'neutral', position: 0 },
  { key: 'draft', color: 'amber', position: 1 },
  { key: 'in-review', color: 'sky', position: 2 },
  { key: 'approved', color: 'emerald', position: 3 },
  { key: 'outdated', color: 'rose', position: 4 },
]

export function defaultStatusLabelKey(key: string): string {
  return `status.default.${key}`
}

export type StatusProblem =
  | 'too-many'
  | 'duplicate-key'
  | 'bad-key'
  | 'empty-label'
  | 'label-too-long'
  | 'bad-color'
  | 'missing-default'
  | 'unknown-key'

/**
 * Checks a workspace's status list. The default keys must all stay (rule 2: labels change, keys do
 * not), custom keys are lowercase words with dashes, and there are at most 8 values.
 */
export function validateStatusList(values: readonly StatusValue[]): StatusProblem | null {
  if (values.length > MAX_STATUS_VALUES) return 'too-many'
  const seen = new Set<string>()
  for (const v of values) {
    if (!/^[a-z][a-z0-9-]{0,23}$/.test(v.key)) return 'bad-key'
    if (seen.has(v.key)) return 'duplicate-key'
    seen.add(v.key)
    const label = v.label.trim()
    // A default value with no label keeps the catalog's own word; a custom value needs one.
    if (label.length === 0 && !(DEFAULT_STATUS_KEYS as readonly string[]).includes(v.key))
      return 'empty-label'
    if (label.length > MAX_STATUS_LABEL) return 'label-too-long'
    if (!(STATUS_COLORS as readonly string[]).includes(v.color)) return 'bad-color'
  }
  for (const key of DEFAULT_STATUS_KEYS) if (!seen.has(key)) return 'missing-default'
  return null
}

/** True when `key` is in the list; `none` always is. */
export function isKnownStatus(values: readonly { key: string }[], key: string): boolean {
  return key === 'none' || values.some((v) => v.key === key)
}

/** The `status:` search term for a status, by key or by label (PGS-465 rule 1). */
export function statusSearchMatches(values: readonly StatusValue[], term: string): string | null {
  const t = term.trim().toLowerCase()
  const hit = values.find((v) => v.key === t || v.label.trim().toLowerCase() === t)
  return hit ? hit.key : null
}

/** Moving to approved by hand is refused while a review is open (PGS-465 rule 4). */
export function statusChangeRefused(input: {
  to: string
  reviewOpen: boolean
}): 'review-open' | null {
  return input.to === 'approved' && input.reviewOpen ? 'review-open' : null
}
