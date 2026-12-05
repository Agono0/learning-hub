/**
 * CAX-002: announce the capture result. One polite live region that exists at load, an alert for a
 * failure, a badge for a context menu capture, and a message that stays long enough to be read
 * (spec 17.10).
 */
export const MESSAGE_MIN_VISIBLE_MS = 6000
export const BADGE_CLEAR_MS = 4000

export type CaptureOutcome =
  | { kind: 'success'; title: string; place: string }
  | { kind: 'failure'; code: string }
  | { kind: 'offline' }
  | { kind: 'cut'; kept: number }

export interface CaptureMessage {
  role: 'status' | 'alert'
  polite: boolean
  template: string
  params: Record<string, string | number>
  minVisibleMs: number
  takesFocus: false
}

/** Rules 5, 6 and 7: success is a status line, a failure is an alert with its next step. */
export function buildCaptureMessage(outcome: CaptureOutcome): CaptureMessage {
  if (outcome.kind === 'success') {
    return {
      role: 'status',
      polite: true,
      template: 'capture.a11y.result.saved',
      params: { title: outcome.title, place: outcome.place },
      minVisibleMs: MESSAGE_MIN_VISIBLE_MS,
      takesFocus: false,
    }
  }
  if (outcome.kind === 'offline') {
    return {
      role: 'status',
      polite: true,
      template: 'capture.a11y.result.savedForLater',
      params: {},
      minVisibleMs: MESSAGE_MIN_VISIBLE_MS,
      takesFocus: false,
    }
  }
  if (outcome.kind === 'cut') {
    return {
      role: 'status',
      polite: true,
      template: 'capture.a11y.result.cut',
      params: { kept: outcome.kept },
      minVisibleMs: MESSAGE_MIN_VISIBLE_MS,
      takesFocus: false,
    }
  }
  return {
    role: 'alert',
    polite: false,
    template: `capture.a11y.error.${outcome.code}`,
    params: {},
    minVisibleMs: MESSAGE_MIN_VISIBLE_MS,
    takesFocus: false,
  }
}

/** Rule 6: the icon carries two characters of text, and the badge clears after four seconds. */
export function badgePlan(ok: boolean): {
  text: 'OK' | '!'
  clearAfterMs: number
  sameTextInPopup: true
} {
  return { text: ok ? 'OK' : '!', clearAfterMs: BADGE_CLEAR_MS, sameTextInPopup: true }
}

/** Rule 6: reopening the popup shows the last result, so a missed badge is recoverable. */
export function lastCaptureLine(input: { at: number; ok: boolean; title: string; place: string }): {
  template: string
  at: number
  text: string
} {
  return {
    template: input.ok ? 'capture.a11y.lastCapture.saved' : 'capture.a11y.lastCapture.failed',
    at: input.at,
    text: input.ok ? `${input.title} - ${input.place}` : 'failed',
  }
}

/** Rule 3: the pairing form says Saved until a real check answers, then Connected. */
export function pairingText(
  check: 'saved' | 'connected' | 'no-answer',
  port?: number,
): { template: string; claimsConnected: boolean; params: Record<string, string | number> } {
  if (check === 'connected') {
    return {
      template: 'capture.a11y.pairing.connected',
      claimsConnected: true,
      params: { port: port ?? 0 },
    }
  }
  if (check === 'no-answer') {
    return {
      template: 'capture.a11y.pairing.noAnswer',
      claimsConnected: false,
      params: { port: port ?? 0 },
    }
  }
  return { template: 'capture.a11y.pairing.saved', claimsConnected: false, params: {} }
}

/** Rule 5: the region is in the HTML at load; a region added later is not announced reliably. */
export function liveRegion(): { role: 'status'; presentAtLoad: true; polite: true } {
  return { role: 'status', presentAtLoad: true, polite: true }
}
