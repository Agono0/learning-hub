/**
 * Decide whether a new installed copy may be created (spec 49, VTB-440 rules 2, 3 and 7).
 *
 * Rules applied, in order:
 *   1. The request must carry a recipient choice (level and the licence line as it was shown).
 *   2. A `view` recipient never installs anything.
 *   3. The same template cannot be installed twice on one device. The refusal names the copy
 *      that already exists so the caller can link to it.
 *   4. A licence, when the creator stated one, must pass `checkLicence`. A creator who stated no
 *      licence sends `null`, and that is accepted as "no licence stated".
 *
 * Updates to an existing copy never reach this function: they keep their id, so the caller only
 * plans brand-new copies. Pure rules: no storage, no network.
 */
import { checkLicence, type Licence } from './licence'
import { RECIPIENT_LEVELS, type RecipientLevel } from './recipient'

export interface ExistingCopy {
  id: string
  templateId: string
}

export type InstallRefusal =
  'recipient-required' | 'bad-level' | 'view-only' | 'duplicate' | 'licence-invalid'

export type InstallPlan =
  | { ok: true; level: RecipientLevel; licence: Licence | null }
  | { ok: false; code: InstallRefusal; existingId?: string; licenceCode?: string }

export interface RecipientChoice {
  level: RecipientLevel
  licence: Licence | null
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

export function planInstall(input: {
  copyId: string
  templateId: string
  recipient: unknown
  existing: readonly ExistingCopy[]
}): InstallPlan {
  if (!isRecord(input.recipient)) return { ok: false, code: 'recipient-required' }
  const level = input.recipient.level
  if (typeof level !== 'string' || !(RECIPIENT_LEVELS as readonly string[]).includes(level)) {
    return { ok: false, code: 'bad-level' }
  }
  if (level === 'view') return { ok: false, code: 'view-only' }

  const twin = input.existing.find(
    (c) => c.id !== input.copyId && c.templateId === input.templateId,
  )
  if (twin) return { ok: false, code: 'duplicate', existingId: twin.id }

  const rawLicence = input.recipient.licence
  if (rawLicence === null || rawLicence === undefined) {
    return { ok: true, level: level as RecipientLevel, licence: null }
  }
  const check = checkLicence(rawLicence)
  if (!check.ok) return { ok: false, code: 'licence-invalid', licenceCode: check.code }
  return { ok: true, level: level as RecipientLevel, licence: check.licence }
}
