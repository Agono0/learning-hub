/**
 * Learning HUB — keyboard usage is never collected (KLM-008).
 *
 * The rule is a refusal, not a setting: no keystroke, key name, shortcut or
 * typing rhythm leaves the device, in any build, for any purpose. A payload
 * that looks like it carries one is rejected before it is sent, so a later
 * feature cannot quietly start collecting it.
 *
 * Owner note: the privacy modules own what telemetry may contain in general;
 * this module is the specific guard for keyboard data.
 */

/** Field names that would carry keystroke data if they ever appeared. */
export const FORBIDDEN_KEYS = [
  'key',
  'keys',
  'keystroke',
  'keystrokes',
  'keypress',
  'shortcut',
  'shortcuts',
  'combo',
  'typingRhythm',
  'dwellMs',
  'flightMs',
] as const

export interface TelemetryVerdict {
  ok: boolean
  /** The offending field paths, empty when the payload is clean. */
  rejected: string[]
}

function walk(value: unknown, path: string, rejected: string[]): void {
  if (Array.isArray(value)) {
    for (const item of value) walk(item, path, rejected)
    return
  }
  if (typeof value !== 'object' || value === null) return
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    const field = path ? `${path}.${key}` : key
    if ((FORBIDDEN_KEYS as readonly string[]).includes(key)) rejected.push(field)
    walk(inner, field, rejected)
  }
}

/**
 * Rejects a telemetry payload that carries keyboard data at any depth. The
 * check is on field names, so it holds for a payload written tomorrow.
 */
export function checkTelemetryPayload(payload: unknown): TelemetryVerdict {
  const rejected: string[] = []
  walk(payload, '', rejected)
  return { ok: rejected.length === 0, rejected }
}

/** The only keyboard fact a build may record: whether it was used at all. */
export function keyboardUsedFlag(used: boolean): { keyboardUsed: boolean } {
  return { keyboardUsed: used }
}

/** Says plainly, for the settings row, that there is nothing to switch off. */
export function telemetryDisclosureKey(): string {
  return 'klm.telemetry.never'
}
