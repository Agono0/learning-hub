/**
 * Shared material: copyright, licence and the takedown path (spec SOC-504). Pure rules. Publishing
 * needs the author's word that the work is theirs or that a licence they name covers it, a
 * copyright report names the original work and the reporter's relationship to it and is decided by
 * a person, and a takedown hides the item from new downloads while leaving local copies alone,
 * because the app cannot reach a copy on someone's device and does not pretend to.
 */

export const LICENCE_MAX = 200
export const REPORT_BODY_MAX = 1000
export const TAKEDOWNS_BEFORE_PAUSE = 3
export const PAUSE_WINDOW_MS = 90 * 86_400_000
export const PUBLISH_PAUSE_MS = 30 * 86_400_000

export type CopyrightError =
  | { code: 'rights_required' }
  | { code: 'licence_too_long' }
  | { code: 'original_work_required' }
  | { code: 'relationship_required' }
  | { code: 'body_too_long' }
  | { code: 'already_responded' }
  | { code: 'not_author' }
  | { code: 'not_taken_down' }

export interface Licence {
  itemId: string
  author: string
  rightsConfirmed: boolean
  /** What the author wrote, shown as they wrote it. The app never verifies it. */
  licence: string | null
}

/** Publishing needs the rights checkbox; the licence field is optional and unverified. */
export function validatePublish(input: {
  rightsConfirmed: boolean
  licence?: string | null
}): { ok: true } | { ok: false; error: CopyrightError } {
  if (!input.rightsConfirmed) return { ok: false, error: { code: 'rights_required' } }
  if ((input.licence ?? '').length > LICENCE_MAX) {
    return { ok: false, error: { code: 'licence_too_long' } }
  }
  return { ok: true }
}

/** A copyright report names the original work and how the reporter is connected to it. */
export function validateCopyrightReport(input: {
  originalWork: string
  relationship: string
  body?: string
}): { ok: true } | { ok: false; error: CopyrightError } {
  if (!input.originalWork.trim()) return { ok: false, error: { code: 'original_work_required' } }
  if (!input.relationship.trim()) return { ok: false, error: { code: 'relationship_required' } }
  if ((input.body ?? '').length > REPORT_BODY_MAX)
    return { ok: false, error: { code: 'body_too_long' } }
  return { ok: true }
}

export type TakedownState = 'reported' | 'taken_down' | 'restored'

/** A taken down item is hidden from the library and from new downloads. Local copies stay. */
export function isDownloadable(state: TakedownState | null): boolean {
  return state !== 'taken_down'
}

export function isListed(state: TakedownState | null): boolean {
  return state !== 'taken_down'
}

/** The author is told and can respond once, and the response is attached to the report. */
export function canRespond(
  state: TakedownState | null,
  existingResponse: string | null,
  byAuthor: boolean,
): { ok: true } | { ok: false; error: CopyrightError } {
  if (!byAuthor) return { ok: false, error: { code: 'not_author' } }
  if (state !== 'taken_down') return { ok: false, error: { code: 'not_taken_down' } }
  if (existingResponse) return { ok: false, error: { code: 'already_responded' } }
  return { ok: true }
}

/**
 * A repeated pattern of takedowns pauses publishing for 30 days. Three takedowns inside 90 days is
 * the pattern, and the pause is recorded so the author is told plainly.
 */
export function publishPausedUntil(takedownTimes: number[], now: number): number | null {
  const recent = takedownTimes.filter((t) => now - t <= PAUSE_WINDOW_MS)
  if (recent.length < TAKEDOWNS_BEFORE_PAUSE) return null
  const latest = Math.max(...recent)
  return latest + PUBLISH_PAUSE_MS
}

export function publishingPaused(takedownTimes: number[], now: number): boolean {
  const until = publishPausedUntil(takedownTimes, now)
  return until !== null && until > now
}
