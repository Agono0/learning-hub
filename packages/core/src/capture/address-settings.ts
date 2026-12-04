/**
 * Capture address management (spec 17.07, CST-005).
 *
 * Copy puts the whole address on the clipboard with a two second confirmation. Rotation warns that
 * the old address keeps working for a day. The held list shows sender, subject and time with release
 * and delete per item. Both lists accept a full address or a domain, and a domain rule is shown with
 * its item count.
 */

export const ADDRESS_COPY_CONFIRM_MS = 2000
/** The old address keeps working for a day after a rotation (rule 2). */
export const ROTATION_GRACE_HOURS = 24

/** Copy the full address and confirm for two seconds (rule 1). */
export function copyAddress(address: string): {
  clipboard: string
  confirmMs: number
  masked: false
} {
  return { clipboard: address, confirmMs: ADDRESS_COPY_CONFIRM_MS, masked: false }
}

/** Rotation warns about the grace window before it happens (rule 2). */
export function rotationWarning(): {
  template: string
  graceHours: number
  params: { hours: number }
  asksFirst: true
} {
  return {
    template: 'capture.settings.rotationWarning',
    graceHours: ROTATION_GRACE_HOURS,
    params: { hours: ROTATION_GRACE_HOURS },
    asksFirst: true,
  }
}

/**
 * The reasons a message can be held for, as the receiver produces them (`mailLimit` in
 * `mail-limits.ts`). A reason outside this list has no wording, so the row shows none rather than
 * a raw key: the vocabulary is the receiver's, not a list invented here.
 */
export const HOLD_REASONS = ['daily-messages', 'daily-bytes', 'sender-hourly'] as const

export type HoldReason = (typeof HOLD_REASONS)[number]

/**
 * The catalog key for a hold reason, and whether the wording names the sender (the hourly limit is
 * per sender, and the row already knows which sender it was).
 */
export function holdReason(reason: string): { key: string; namesSender: boolean } | null {
  if (!(HOLD_REASONS as readonly string[]).includes(reason)) return null
  return { key: `capture.mail.hold.${reason}`, namesSender: reason === 'sender-hourly' }
}

/** The held list with both actions and the reason per row (rule 3). */
export function heldRows(
  held: { id: string; sender: string; subject: string; receivedAt: number; reason: string }[],
): {
  rows: {
    id: string
    sender: string
    subject: string
    receivedAt: number
    reason: { key: string; namesSender: boolean } | null
    release: true
    delete: true
  }[]
} {
  return {
    rows: held.map((item) => ({
      id: item.id,
      sender: item.sender,
      subject: item.subject,
      receivedAt: item.receivedAt,
      reason: holdReason(item.reason),
      release: true as const,
      delete: true as const,
    })),
  }
}

/** A rule accepts a full address or a domain (rule 4). */
export function ruleKind(rule: string): { kind: 'address' | 'domain' | 'invalid'; value: string } {
  const value = rule.trim().toLowerCase()
  if (value.includes('@')) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
      ? { kind: 'address', value }
      : { kind: 'invalid', value }
  }
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(value)
    ? { kind: 'domain', value }
    : { kind: 'invalid', value }
}

/** A domain rule shows how many items it covers (rule 5). */
export function domainCount(rule: string, senders: string[]): { rule: string; items: number } {
  const parsed = ruleKind(rule)
  if (parsed.kind !== 'domain') return { rule: parsed.value, items: 0 }
  const suffix = `@${parsed.value}`
  return {
    rule: parsed.value,
    items: senders.filter((sender) => sender.toLowerCase().endsWith(suffix)).length,
  }
}
