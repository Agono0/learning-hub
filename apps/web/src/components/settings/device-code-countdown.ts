/**
 * What the add-a-device panel shows while its one-time code is on screen.
 *
 * `packages/core/src/time/codes.ts` is the timing and the wording: the countdown in coarse text, the
 * resend gate, and how often a screen reader may hear the clock. It has no caller. This module joins
 * it to the two things the panel knows and core does not, the moment the code arrived and the moment
 * the server says it stops working, and returns the answers the panel renders. The join lives here
 * rather than in the component so the rows can be asserted without a DOM.
 */
import {
  canResend,
  codeCountdown,
  codeRemaining,
  shouldAnnounceCountdown,
} from '@learning-hub/core/time/codes'

export interface DeviceCodeView {
  /** The countdown as a reader sees it: `9m 40s`, `45s`, `Expired`. */
  countdown: string
  /** True once the code the server issued no longer works. */
  expired: boolean
  /** True when the panel may ask the server for another code. */
  canResend: boolean
  /** True when the live region should take the countdown now. */
  announce: boolean
}

export interface DeviceCodeInput {
  /** When this browser received the code. */
  issuedAtMs: number
  /** When the server says the code stops working. */
  expiresAtMs: number
  nowMs: number
  /** When the live region last took the countdown, or null if it never has. */
  lastAnnouncedMs: number | null
}

export function deviceCodeView(input: DeviceCodeInput): DeviceCodeView {
  const windowMs = Math.max(0, input.expiresAtMs - input.issuedAtMs)
  const remainingMs = codeRemaining(input.issuedAtMs, input.nowMs, windowMs)
  return {
    countdown: codeCountdown(remainingMs),
    expired: remainingMs <= 0,
    canResend: canResend(input.issuedAtMs, input.nowMs),
    announce: shouldAnnounceCountdown(input.lastAnnouncedMs, remainingMs, input.nowMs),
  }
}
