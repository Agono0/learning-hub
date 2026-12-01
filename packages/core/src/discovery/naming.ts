/**
 * DNS-SD instance naming (spec 26-local-sync-device-discovery: DISC-003, DISC-007, DISC-065).
 *
 * The instance part of `<Instance>.<Service>.<Domain>` is the only user-facing string discovery
 * publishes, so it is validated by encoded octets, never by character count (DISC-007 rule 4):
 * a 30-character Arabic name is 60 octets and must fit the same 63-octet label as an ASCII one.
 *
 * Rules encoded here:
 * - NFC first: the same Arabic word in two byte forms is one name (DISC-007 rule 2).
 * - Control characters 0x00-0x1F and 0x7F are refused; spaces, case, punctuation and non-Roman
 *   text are allowed (DISC-007 rule 1).
 * - Over-length input is refused before publish with the octet budget, never truncated silently
 *   (DISC-007 rule 4, `name_too_long`).
 * - A name conflict renames with an ASCII ` (2)`, ` (3)` suffix so an Arabic base name survives
 *   intact and the suffix does not break NFC (DISC-003 rule 4).
 * - The default name is a device label, never a MAC address, serial number or hex string
 *   (DISC-007 rule 5).
 */
import { MAX_INSTANCE_CHARS, MAX_LABEL_OCTETS, SERVICE_TYPE } from './constants'

export type NameRefusal = 'empty' | 'control_chars' | 'too_many_chars' | 'too_many_octets'

export interface NameValidation {
  ok: boolean
  /** The normalized name to publish, present only when `ok`. */
  name?: string
  /** Encoded octets of the normalized name. */
  octets: number
  /** The octet budget the name is measured against. */
  limit: number
  reason?: NameRefusal
}

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/

/** UTF-8 octet length, the only measure that matters for a DNS label. */
export function utf8Octets(value: string): number {
  return new TextEncoder().encode(value).length
}

/** Canonical precomposed form (DISC-007 rule 2). */
export function normalizeInstanceName(input: string): string {
  return input.normalize('NFC')
}

/** Validates a candidate instance name and returns the normalized form when it is usable. */
export function validateInstanceName(input: string): NameValidation {
  const name = normalizeInstanceName(input)
  const octets = utf8Octets(name)
  const limit = MAX_LABEL_OCTETS
  if (name.trim() === '') return { ok: false, octets, limit, reason: 'empty' }
  if (CONTROL_CHARACTERS.test(name)) return { ok: false, octets, limit, reason: 'control_chars' }
  if (Array.from(name).length > MAX_INSTANCE_CHARS) {
    return { ok: false, octets, limit, reason: 'too_many_chars' }
  }
  if (octets > limit) return { ok: false, octets, limit, reason: 'too_many_octets' }
  return { ok: true, name, octets, limit }
}

/** True when the value looks like a MAC address or a hex serial, which a default name must not be. */
export function looksLikeHardwareIdentifier(value: string): boolean {
  const compact = value.replace(/[\s:-]/g, '')
  return /^[0-9a-fA-F]{12,}$/.test(compact)
}

/**
 * The name a device publishes before the user renames it (DISC-007 rules 5 and 6). Built from a
 * user label or a device model, never from hardware identifiers, and trimmed to the budget.
 */
export function defaultInstanceName(
  options: { ownerLabel?: string; deviceModel?: string } = {},
): string {
  const candidate = options.ownerLabel?.trim() || options.deviceModel?.trim()
  if (candidate && !looksLikeHardwareIdentifier(candidate)) {
    const validation = validateInstanceName(candidate)
    if (validation.ok && validation.name) return validation.name
  }
  return 'Learning Hub'
}

/**
 * The next name to try after a conflict (DISC-003 rule 4): ` (2)`, ` (3)` and so on, keeping the
 * base name intact and staying inside the label budget by shortening the base, never the suffix.
 */
export function conflictName(base: string, attempt: number): string {
  const suffix = ` (${attempt})`
  const normalized = normalizeInstanceName(base)
  const budget = MAX_LABEL_OCTETS - utf8Octets(suffix)
  const characters = Array.from(normalized)
  let trimmed = ''
  for (const character of characters) {
    const next = trimmed + character
    if (utf8Octets(next) > budget) break
    trimmed = next
  }
  return `${trimmed.trimEnd()}${suffix}`
}

/**
 * Names to try in order after repeated conflicts. Attempt 1 is the base name; attempt 2 and
 * beyond add the suffix (DISC-003 rule 4).
 */
export function nameAttempts(base: string, limit: number): string[] {
  const attempts = [normalizeInstanceName(base)]
  for (let attempt = 2; attempts.length < limit; attempt += 1) {
    attempts.push(conflictName(base, attempt))
  }
  return attempts
}

/** The fully qualified name a peer is browsed under (DISC-007 rule 8). */
export function instanceFqdn(instanceName: string): string {
  return `${normalizeInstanceName(instanceName)}.${SERVICE_TYPE}`
}
