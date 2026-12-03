/**
 * One table for capture size and type policy (spec 17.06, CAP-012).
 *
 * Every surface reads this table instead of hardcoding a number: kind, MIME types, per item cap, per
 * day cap and whether a preview is supported. A rejection message names the cap from the table, so the
 * message and the rule cannot drift apart, and a picker only lists the types the table allows.
 */

export type PolicyKind = 'text' | 'link' | 'image' | 'file' | 'voice' | 'scan'

export interface PolicyRow {
  kind: PolicyKind
  mimeTypes: string[]
  perItemBytes: number
  perDayBytes: number
  preview: boolean
}

export const CAPTURE_POLICY: PolicyRow[] = [
  {
    kind: 'text',
    mimeTypes: ['text/plain'],
    perItemBytes: 1024 * 1024,
    perDayBytes: 50 * 1024 * 1024,
    preview: true,
  },
  {
    kind: 'link',
    mimeTypes: ['text/uri-list'],
    perItemBytes: 8 * 1024,
    perDayBytes: 8 * 1024 * 1024,
    preview: true,
  },
  {
    kind: 'image',
    mimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
    perItemBytes: 25 * 1024 * 1024,
    perDayBytes: 500 * 1024 * 1024,
    preview: true,
  },
  {
    kind: 'file',
    mimeTypes: ['application/*'],
    perItemBytes: 25 * 1024 * 1024,
    perDayBytes: 500 * 1024 * 1024,
    preview: false,
  },
  {
    kind: 'voice',
    mimeTypes: ['audio/*'],
    perItemBytes: 200 * 1024 * 1024,
    perDayBytes: 1024 * 1024 * 1024,
    preview: true,
  },
  {
    kind: 'scan',
    mimeTypes: ['image/png', 'image/jpeg'],
    perItemBytes: 25 * 1024 * 1024,
    perDayBytes: 500 * 1024 * 1024,
    preview: true,
  },
]

/** The row a surface reads, or nothing when the kind is not in the table. */
export function policyFor(kind: string): PolicyRow | null {
  return CAPTURE_POLICY.find((row) => row.kind === kind) ?? null
}

/** A picker lists only the types the table allows for that kind (rule 2). */
export function pickerTypes(kind: PolicyKind): string[] {
  return policyFor(kind)?.mimeTypes ?? []
}

/** The rejection message names the cap from the table (rule 3). */
export function rejectionMessage(
  kind: string,
  byteSize: number,
): {
  template: string
  capBytes: number
  over: boolean
} | null {
  const row = policyFor(kind)
  if (row === null) return null
  return {
    template: 'capture.policy.tooLarge',
    capBytes: row.perItemBytes,
    over: byteSize > row.perItemBytes,
  }
}

/** A type is accepted for a kind only when the table says so. */
export function typeAccepted(kind: string, mimeType: string): boolean {
  const row = policyFor(kind)
  if (row === null) return false
  const mime = mimeType.toLowerCase().split(';')[0].trim()
  return row.mimeTypes.some((allowed) =>
    allowed.endsWith('/*')
      ? mime.startsWith(allowed.slice(0, allowed.length - 1))
      : mime === allowed,
  )
}

/** The caps live here and nowhere else, which is what the grep test asserts (rules 4 and 5). */
export function capsSource(): { table: PolicyRow[]; otherModulesHoldCaps: false } {
  return { table: CAPTURE_POLICY, otherModulesHoldCaps: false }
}
