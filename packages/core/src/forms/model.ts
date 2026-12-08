/**
 * Form model (FFM-001, FFM-009, spec 14.2/14.3).
 *
 * A form is a saved view over exactly one database that writes rows: it has
 * no second store, so a submission is immediately a database row (FFM-001
 * rules 1 and 3). This module owns the form record, the builder state model
 * and the stated builder limits. Field rules live in `fields.ts`, visibility
 * conditions in `conditions.ts`, submission validation in `validate.ts`.
 */

/** Error with a stable machine code, matching the databases module style. */
export class FormError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'FormError'
  }
}

/**
 * Builder limits (FFM-009 rule 1, `proposal` values). They are shown in the
 * builder and hitting one disables the add action with the limit named
 * (rule 2), so they are part of the model, not just UI constants.
 */
export const FORM_LIMITS = {
  fields: 100,
  sections: 20,
  conditions: 10,
  fileFields: 5,
  /** Character limits count characters, never bytes (FRM-021). */
  labelChars: 200,
  helpChars: 2000,
  titleChars: 300,
  descriptionChars: 5000,
  /** Idempotency key replay window (FRS-004 rule 2, `proposal`). */
  idempotencyWindowHours: 24,
  /** Server-side draft retention (FFM-004 rule 5, `proposal`). */
  draftRetentionDays: 30,
} as const

/**
 * Property types that can never accept anonymous user input (FFM-001 rule 6,
 * FRM-001). `formula` and `rollup` do not exist in PROPERTY_TYPES yet, but
 * the refusal list names them so a future property type cannot slip in.
 * `unique_id` and `auto_number` (DBS-191) are assigned by the server when the
 * row is created, so a form must never ask for them either.
 */
export const NON_WRITABLE_PROPERTY_TYPES = [
  'formula',
  'rollup',
  'created_time',
  'edited_time',
  'created_by',
  'unique_id',
  'auto_number',
  'files',
] as const

/** Property types the field picker offers (FFM-002): everything writable. */
export const WRITABLE_PROPERTY_TYPES = [
  'title',
  'text',
  'number',
  'select',
  'multi_select',
  'date',
  'checkbox',
  'url',
  'email',
] as const

export type WritablePropertyType = (typeof WRITABLE_PROPERTY_TYPES)[number]

/** Builder states (FFM-009 rule 3). `broken` means at least one field cannot
 * be rendered; a broken form cannot be published or accept submissions
 * (rule 4). */
export const FORM_STATES = ['draft', 'published', 'closed', 'broken'] as const
export type FormState = (typeof FORM_STATES)[number]

/** Why a form closed (FRS-008 rule 4): the closed page names the reason. */
export const CLOSE_REASONS = ['switch', 'date', 'count'] as const
export type CloseReason = (typeof CLOSE_REASONS)[number]

/**
 * The form record. Mirrors the `forms` table (FFM-001 Data): settings is a
 * JSON document for notify, closing rules, identity and confirmation config
 * so the table stays narrow.
 */
export interface Form {
  id: string
  /** Exactly one database (FFM-001 rule 1). */
  databaseId: string
  /** One workspace; a form inherits nothing from another (rule 9). */
  workspaceId: string
  /** The owner's account id; submissions write rows as this principal
   * (FFM-001 rule 10), never as the anonymous submitter. */
  ownerId: string
  title: string
  description: string
  state: FormState
  /** Unguessable public link id, separate from the form id (FRS-001 rule 3).
   * Null while the form has never been published. */
  publicId: string | null
  /** Set when the owner rotates the link (FRS-005 rule 9). */
  publicIdRotatedAt: string | null
  /** Scheduled opening (SOP-001, spec 14.50): the instant the form starts
   * accepting responses (ISO UTC) and the zone the owner stated for it, so the
   * moment reads back in the zone they chose. Null opens on publish. Closing
   * rules stay independent of this one (rule 4). */
  opensAt: string | null
  opensAtTz: string | null
  /** Closing rules (FRS-008): independent, any one closes the form. */
  closesAt: string | null
  maxResponses: number | null
  closedReason: CloseReason | null
  settings: FormSettings
  createdAt: string
  updatedAt: string
}

/** JSON settings document. Kept small; per-feature modules own their keys. */
export interface FormSettings {
  /** Identity (FRS-006): anonymous is the default (rule 1). */
  identity: 'anonymous' | 'signed-in'
  /** Whether submitters may edit inside a window (FRS-009 rule 3, off by
   * default) and the window in minutes (default 15, `proposal`). */
  allowEdit: boolean
  editWindowMinutes: number
  /** Confirmation page (FRM-005): message plus an optional https-only
   * redirect target. */
  confirmationMessage: string
  redirectUrl: string | null
  /** Owner-authored consent text (FRS-006 rule 5), versioned on publish. */
  consentText: string
  /** Sensitive-data marker (FRS-006 rule 6, `proposal`): shows a warning
   * line the owner cannot remove. */
  collectsSensitiveData: boolean
  /** Owner notifications (FRS-003): digest is the default (rule 3). */
  notify: { mode: 'off' | 'digest' | 'immediate'; digestHour: number }
  /** The form's declared time zone for date fields (FFM-002 rule 4) and the
   * closing date (FRS-008 rule 2). Defaults to the owner's zone. */
  timezone: string
  /** The form's language; drives the published page direction. */
  language: string
}

export function defaultFormSettings(timezone: string): FormSettings {
  return {
    identity: 'anonymous',
    allowEdit: false,
    editWindowMinutes: 15,
    confirmationMessage: '',
    redirectUrl: null,
    consentText: '',
    collectsSensitiveData: false,
    notify: { mode: 'digest', digestHour: 9 },
    timezone,
    language: 'en',
  }
}

/**
 * A redirect target is restricted to https URLs (FRM-005): a public form can
 * never bounce a submitter to a javascript: or plain-http address.
 */
export function assertSafeRedirectUrl(url: string): void {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new FormError('invalid_redirect', 'The redirect target is not a valid URL')
  }
  if (parsed.protocol !== 'https:')
    throw new FormError('invalid_redirect', 'The redirect target must be an https URL')
}

/**
 * Allowed state transitions. Publish and close are explicit owner actions
 * (FRS-001 rule 1); `broken` is derived from the field set, not a switch.
 */
export function assertFormTransition(from: FormState, to: FormState): void {
  const allowed: Record<FormState, FormState[]> = {
    draft: ['published', 'broken'],
    published: ['closed', 'broken'],
    // Reopening keeps the same link (FRS-001 rule 5): closed goes back to
    // published, never to a fresh link.
    closed: ['published', 'broken'],
    broken: ['draft'],
  }
  if (from === to) return
  if (!allowed[from].includes(to))
    throw new FormError('bad_transition', `A form cannot move from ${from} to ${to}`)
}

/**
 * Reopening rules (FRS-008 rule 5): the switch and count clear, a past date
 * rule survives and must be changed explicitly, so the caller can refuse a
 * reopen that would instantly re-close without the owner noticing.
 */
export function reopenSettings(
  form: Pick<Form, 'closesAt' | 'maxResponses'>,
  now: string,
): { closesAt: string | null; maxResponses: null; staleDate: boolean } {
  const staleDate = form.closesAt !== null && form.closesAt <= now
  return { closesAt: form.closesAt, maxResponses: null, staleDate }
}

/**
 * Whether the form currently accepts submissions (FRS-008 rules 1, 3 and 6).
 * A refused submission never counts toward the cap; the caller passes the
 * accepted count only.
 */
export function closureStatus(
  form: Pick<Form, 'state' | 'closesAt' | 'maxResponses' | 'closedReason' | 'settings'>,
  acceptedCount: number,
  now: string,
): { open: boolean; reason: CloseReason | null } {
  if (form.state === 'closed' || form.state === 'broken')
    return { open: false, reason: form.closedReason ?? 'switch' }
  if (form.state !== 'published') return { open: false, reason: null }
  // The date rule closes at the end of that day in the form's zone (rule 2);
  // the caller stores closesAt already resolved to that instant.
  if (form.closesAt !== null && now > form.closesAt) return { open: false, reason: 'date' }
  if (form.maxResponses !== null && acceptedCount >= form.maxResponses)
    return { open: false, reason: 'count' }
  return { open: true, reason: null }
}
