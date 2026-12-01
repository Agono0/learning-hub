/**
 * Room codes a person can read out loud (spec SOC-803). The alphabet and the six character length
 * come from `online/index.ts` and omit 0, 1, I, L and O. Entry ignores case, spaces and hyphens so
 * a spoken code works when typed badly; a released code is not reused for 24 hours; five wrong
 * attempts in a minute wait; and a wrong code never says whether a room once existed.
 */
import { ROOM_CODE_ALPHABET } from './index'

export const ROOM_CODE_LENGTH = 6
export const CODE_REUSE_MS = 24 * 3_600_000
export const ATTEMPT_LIMIT = 5
export const ATTEMPT_WINDOW_MS = 60_000

/** Case, spaces and hyphens are noise: a code read aloud should still work. */
export function normalizeCode(input: string): string {
  return input.replace(/[\s-]+/g, '').toUpperCase()
}

/** A code is six characters, all from the alphabet that omits the confusable ones. */
export function isValidCode(input: string): boolean {
  const code = normalizeCode(input)
  if (code.length !== ROOM_CODE_LENGTH) return false
  return [...code].every((c) => ROOM_CODE_ALPHABET.includes(c))
}

/** A generated code never carries 0, 1, I, L or O, because the alphabet does not. */
export function generateCode(random: () => number = Math.random): string {
  let code = ''
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(random() * ROOM_CODE_ALPHABET.length)]
  }
  return code
}

/** A released code waits 24 hours before a new room may take it. */
export function codeReusable(releasedAt: number | null, now: number): boolean {
  return releasedAt === null || now - releasedAt >= CODE_REUSE_MS
}

/** Five wrong attempts in a minute wait, and the wait is stated. */
export function attemptRefusal(
  attemptsInWindow: number,
): { ok: true } | { ok: false; error: { code: 'too_many_attempts'; waitMs: number } } {
  return attemptsInWindow < ATTEMPT_LIMIT
    ? { ok: true }
    : { ok: false, error: { code: 'too_many_attempts', waitMs: ATTEMPT_WINDOW_MS } }
}

/** A wrong code says the room was not found, and nothing about a room that once existed. */
export function wrongCodeMessage(): { code: 'not_found'; detail: string } {
  return { code: 'not_found', detail: 'room not found' }
}
