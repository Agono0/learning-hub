/**
 * The licence line a template release carries and that a recipient sees before installing
 * (spec 49, VTB-440 rule 3). A short fixed list of kinds plus optional free text of up to 200
 * characters. The kinds are named in plain words, never by acronym. The list is local to this
 * package until the marketplace licence list (MKT-2400) is shared, and the marketplace does not
 * interpret a licence for the user.
 */

export const LICENCE_KINDS = [
  'all-rights-reserved',
  'share-with-credit',
  'share-alike-with-credit',
  'share-with-credit-not-for-sale',
  'custom',
] as const
export type LicenceKind = (typeof LICENCE_KINDS)[number]

export const LICENCE_TEXT_MAX = 200

export interface Licence {
  kind: LicenceKind
  /** Free text. Required for `custom`, optional for the other kinds. */
  text: string
}

export type LicenceCheck =
  | { ok: true; licence: Licence }
  | {
      ok: false
      code: 'not-an-object' | 'unknown-kind' | 'text-required' | 'text-too-long'
    }

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Validate a licence coming from a request or from storage. Never throws. */
export function checkLicence(input: unknown): LicenceCheck {
  if (!isRecord(input)) return { ok: false, code: 'not-an-object' }
  const kind = input.kind
  if (typeof kind !== 'string' || !(LICENCE_KINDS as readonly string[]).includes(kind)) {
    return { ok: false, code: 'unknown-kind' }
  }
  const rawText = typeof input.text === 'string' ? input.text.trim() : ''
  if (rawText.length > LICENCE_TEXT_MAX) return { ok: false, code: 'text-too-long' }
  if (kind === 'custom' && rawText === '') return { ok: false, code: 'text-required' }
  return { ok: true, licence: { kind: kind as LicenceKind, text: rawText } }
}
