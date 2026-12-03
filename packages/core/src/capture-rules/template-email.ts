/**
 * Learning HUB: template variables and the private capture address (TPL-002,
 * EML-001, EML-003). The variable list is closed. An unknown variable renders
 * as written and is reported with its position.
 */

export const TEMPLATE_VARIABLES = [
  'date',
  'time',
  'title',
  'url',
  'source',
  'author',
  'selection',
  'tags',
] as const
export type TemplateVariable = (typeof TEMPLATE_VARIABLES)[number]

export interface UnknownVariable {
  name: string
  position: number
}

export interface Rendered {
  text: string
  unknown: UnknownVariable[]
  /** Known variables that had no value. They render empty and mark the item. */
  missing: string[]
}

const VAR = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g

/** Names are case sensitive and use one syntax, `{{name}}`. */
export function renderTemplate(
  template: string,
  values: Partial<Record<TemplateVariable, string>>,
): Rendered {
  const unknown: UnknownVariable[] = []
  const missing: string[] = []
  const text = template.replace(VAR, (whole, name: string, offset: number) => {
    if (!(TEMPLATE_VARIABLES as readonly string[]).includes(name)) {
      unknown.push({ name, position: offset })
      return whole
    }
    const v = values[name as TemplateVariable]
    if (v === undefined || v === '') {
      if (!missing.includes(name)) missing.push(name)
      return ''
    }
    return v
  })
  return { text, unknown, missing }
}

export const ROTATION_GRACE_MS = 24 * 60 * 60 * 1000

export interface CaptureAddress {
  token: string
  issuedAt: number
  /** Set when this address was rotated out. */
  retiredAt?: number
}

export type MailVerdict = 'accept' | 'bounce' | 'hold'

/** A rotated address stays alive for 24 hours, then bounces. An unlisted sender is held when an allow list exists. */
export function routeMail(input: {
  address: CaptureAddress | null
  nowMs: number
  sender: string
  allow: readonly string[]
  block: readonly string[]
}): MailVerdict {
  const a = input.address
  if (!a) return 'bounce'
  if (a.retiredAt !== undefined && input.nowMs - a.retiredAt >= ROTATION_GRACE_MS) return 'bounce'
  const s = input.sender.trim().toLowerCase()
  if (input.block.map((x) => x.toLowerCase()).includes(s)) return 'bounce'
  if (input.allow.length > 0 && !input.allow.map((x) => x.toLowerCase()).includes(s)) return 'hold'
  return 'accept'
}

/** The address shows masked, with a copy action elsewhere. */
export function maskAddress(address: string): string {
  const [local = '', domain = ''] = address.split('@')
  if (local.length <= 4) return `${'•'.repeat(local.length)}@${domain}`
  return `${local.slice(0, 2)}${'•'.repeat(local.length - 4)}${local.slice(-2)}@${domain}`
}

export const MAX_FORWARD_DEPTH = 5

/** A chain deeper than 5 levels is flattened with a note. */
export function forwardDepth(depth: number): {
  flatten: boolean
  note: boolean
  keepLevels: number
} {
  return depth > MAX_FORWARD_DEPTH
    ? { flatten: true, note: true, keepLevels: MAX_FORWARD_DEPTH }
    : { flatten: false, note: false, keepLevels: depth }
}

/** Tracking pixels are removed. Remote images are never fetched. */
export function stripTrackingPixels(html: string): string {
  return html.replace(/<img\b[^>]*\b(width|height)\s*=\s*["']?1(px)?["']?[^>]*>/gi, '')
}

/** The original sender is stored as text, not as a contact link, unless the person confirms. */
export function senderStorage(confirmedLink: boolean): 'text' | 'contact-link' {
  return confirmedLink ? 'contact-link' : 'text'
}
