/**
 * The rules every admin export in this folder shares (spec 15.42 MEX-002, 15.89 AEX-001/002).
 *
 * Why a rules file: both exports are documents a person files with an auditor, so the shape
 * of each one is fixed by rule and written down in one place. A later feature that wants a
 * new column has to change this file, where the exclusion list sits right next to it.
 */

/**
 * Columns the member roster may carry (MEX-001 rule 1). Identity and state only.
 * Header names are stable English identifiers (MEX-001 rule 6, FRS-007's discipline): a
 * script that reads the file must not re-learn headers per release.
 */
export const ROSTER_COLUMNS = [
  'name',
  'email',
  'role',
  'status',
  'joined_date',
  'invited_date',
] as const

/**
 * Things a roster must never carry (MEX-002 rule 1). The test audits ROSTER_COLUMNS against
 * this list, so adding "last_active" to the roster fails a test before it fails a review.
 */
export const ROSTER_FORBIDDEN_COLUMNS = [
  'last_active',
  'last_activity',
  'last_activity_date',
  'usage',
  'reviews',
  'study_minutes',
  'ip',
  'device',
  'secondary_email',
  'recovery_email',
] as const

/**
 * Columns of the audit export (AEX-002 rule 1). One row per event: when, who, what, to what.
 * `result` is always `ok`: the log only records acts that happened.
 */
export const AUDIT_COLUMNS = [
  'timestamp_utc',
  'actor_id',
  'action',
  'target_kind',
  'target_id',
  'result',
] as const

/** Payload-carrying fields of an audit row. They never export (AEX-002 rule 3). */
export const AUDIT_PAYLOAD_FIELDS = ['oldValue', 'newValue'] as const

/** The longest range one audit export may span, in days (AEX-001 rule 1: "a year"). */
export const AUDIT_MAX_SPAN_DAYS = 366

/** Typed failure so a route can answer with a stable code instead of a stack trace. */
export class AdminExportError extends Error {
  constructor(
    readonly code:
      | 'range_invalid'
      | 'range_too_long'
      | 'range_incomplete'
      | 'not_owner'
      | 'password_required'
      | 'password_too_short'
      | 'wrong_password'
      | 'pin_limit'
      | 'schedule_invalid'
      | 'not_found'
      | 'expired',
    message: string,
  ) {
    super(message)
    this.name = 'AdminExportError'
  }
}
