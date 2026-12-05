/**
 * CAX-008: capture errors say what to do next. Seven codes, one sentence and one next step each, the
 * words "nothing was saved" where that is true, a redacted log of the last twenty, and a port
 * explanation instead of a silent fallback (spec 17.10).
 *
 * The module sits under `capture/a11y/` rather than at `capture/errors.ts`, which the spec names,
 * because that path would shadow `src/errors` in the capture barrel.
 */
export const CAPTURE_ERROR_CODES = [
  'bad_url',
  'blank_selection',
  'no_deck',
  'no_backend',
  'too_large',
  'unreadable',
  'rejected',
] as const

export type CaptureErrorCode = (typeof CAPTURE_ERROR_CODES)[number]

import { PORT_MAX, PORT_MIN } from './preview-limits'

/** The port range the pairing form accepts, re-exported so the form and its message agree. */
export { PORT_MAX, PORT_MIN }

export interface CaptureErrorCopy {
  sentence: string
  nextStep: string
  nothingSaved: boolean
  role: 'alert'
}

/** Rules 3, 4 and 6: one sentence, one next step, the truth about what was saved, an alert role. */
function copy(code: CaptureErrorCode, nothingSaved: boolean): CaptureErrorCopy {
  return {
    sentence: `capture.a11y.error.${code}.sentence`,
    nextStep: `capture.a11y.error.${code}.next`,
    nothingSaved,
    role: 'alert',
  }
}

export const CAPTURE_ERRORS: Record<CaptureErrorCode, CaptureErrorCopy> = {
  bad_url: copy('bad_url', true),
  blank_selection: copy('blank_selection', true),
  no_deck: copy('no_deck', true),
  no_backend: copy('no_backend', true),
  too_large: copy('too_large', true),
  unreadable: copy('unreadable', false),
  rejected: copy('rejected', true),
}

export function captureErrorFor(code: CaptureErrorCode): CaptureErrorCopy {
  return CAPTURE_ERRORS[code]
}

export function isCaptureErrorCode(value: string): value is CaptureErrorCode {
  return (CAPTURE_ERROR_CODES as readonly string[]).includes(value)
}

/** Rule 2: a replaced port is explained instead of silently swapped. */
export function portExplanation(
  value: string,
  fallback: number,
): {
  used: number
  template: string
  params: { value: string; fallback: number; min: number; max: number }
} {
  const parsed = Number.parseInt(value, 10)
  const valid =
    Number.isFinite(parsed) &&
    parsed >= PORT_MIN &&
    parsed <= PORT_MAX &&
    String(parsed) === value.trim()
  return {
    used: valid ? parsed : fallback,
    template: valid ? '' : 'capture.a11y.pairing.portRange',
    params: { value, fallback, min: PORT_MIN, max: PORT_MAX },
  }
}

export interface ErrorEntry {
  at: number
  code: CaptureErrorCode
}

/** Rule 7: the last twenty codes, no page text and no token. */
export function errorRing(
  ring: readonly ErrorEntry[],
  entry: ErrorEntry,
  limit = 20,
): ErrorEntry[] {
  return [...ring, { at: entry.at, code: entry.code }].slice(-limit)
}

/** Rule 5: a token never appears in a message, and neither does a stack trace. */
export function redact(message: string, token: string): string {
  const withoutToken = token.trim() === '' ? message : message.split(token).join('[redacted]')
  return withoutToken
    .replace(/\bat\s+\S+\s*\(.*?:\d+:\d+\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function textIconPair(): { icon: true; colorAlone: false } {
  return { icon: true, colorAlone: false }
}
