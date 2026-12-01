/**
 * Reviewing a third-party component before it goes in (MNT-007).
 *
 * A dependency that renders its own markup brings its own accessibility, and nobody can fix it from
 * here. So the review is a checklist, the licence must be permissive, keyboard use and accessible names
 * are tested by hand, and there is a written fallback for the day the library is abandoned.
 *
 * What it does not do: it does not fetch a licence or run a browser. It judges what it is told.
 */

/** One review item. */
export interface LibReviewItem {
  id: string
  key: string
  required: boolean
}

/** The review checklist (rules 1 and 2). */
export const LIB_REVIEW_CHECKLIST: readonly LibReviewItem[] = [
  { id: 'license', key: 'a16.maint.libs.license', required: true },
  { id: 'keyboard', key: 'a16.maint.libs.keyboard', required: true },
  { id: 'names', key: 'a16.maint.libs.names', required: true },
  { id: 'rtl', key: 'a16.maint.libs.rtl', required: true },
  { id: 'bundle', key: 'a16.maint.libs.bundle', required: false },
  { id: 'maintained', key: 'a16.maint.libs.maintained', required: true },
  { id: 'fallback', key: 'a16.maint.libs.fallback', required: true },
] as const

/** The licences this project accepts (rule 4: open and permissive only). */
export const PERMISSIVE_LICENSES = [
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  '0BSD',
  'Unlicense',
] as const

/** True when a licence may be used. */
export function licenseAllowed(spdx: string): boolean {
  return (PERMISSIVE_LICENSES as readonly string[]).includes(spdx)
}

/** What a review records (rule 5). */
export interface LibReviewRecord {
  name: string
  version: string
  license: string
  /** Which required items were verified, and how. */
  verified: Record<string, string>
  fallback: string
  reviewedAt: number
}

/** The problems with a review record, empty when it is complete. */
export function reviewProblems(record: LibReviewRecord): string[] {
  const problems: string[] = []
  if (!licenseAllowed(record.license)) problems.push('license')
  for (const item of LIB_REVIEW_CHECKLIST) {
    if (!item.required) continue
    const note = record.verified[item.id]
    if (note === undefined || note.trim() === '') problems.push(item.id)
  }
  if (record.fallback.trim() === '') problems.push('fallback')
  return problems
}

/** True when the record is complete enough to merge (rule 3: there is always a fallback plan). */
export function reviewComplete(record: LibReviewRecord): boolean {
  return reviewProblems(record).length === 0
}
