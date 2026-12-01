/**
 * CPA-002: the access request says what it is for. One sentence naming the action, one naming what is
 * excluded, requested from a user action, with a thirty day suppression after a second denial
 * (spec 17.11).
 */
export const DENIAL_SUPPRESSION_DAYS = 30

const DAY_MS = 24 * 60 * 60 * 1000

export interface AccessExplanation {
  origin: string
  action: string
  excludes: string[]
  beforeBrowserPrompt: true
  paraphrasesBrowserPrompt: false
}

/** Rules 1, 2 and 5: our words never stand in for the browser's own prompt. */
export function accessExplanation(origin: string): AccessExplanation {
  return {
    origin,
    action: 'capture.a11y.access.readForClip',
    excludes: [
      'capture.a11y.access.noHistory',
      'capture.a11y.access.noOtherTabs',
      'capture.a11y.access.noFormFields',
      'capture.a11y.access.noPasswords',
    ],
    beforeBrowserPrompt: true,
    paraphrasesBrowserPrompt: false,
  }
}

/** Rule 3: the request comes from a click or a command, never on install or a timer. */
export function requestAllowedFrom(trigger: 'install' | 'timer' | 'user-action'): boolean {
  return trigger === 'user-action'
}

export interface DenialState {
  suppressed: boolean
  until: number | null
  denials: number
  canRetry: true
}

/** Rule 6: a second denial for the same origin suppresses our prompt for thirty days. */
export function denialState(denials: readonly number[], now: number): DenialState {
  const count = denials.length
  const last = count === 0 ? null : (denials[count - 1] ?? null)
  const suppressed = count >= 2 && last !== null && now < last + DENIAL_SUPPRESSION_DAYS * DAY_MS
  return {
    suppressed,
    until: suppressed && last !== null ? last + DENIAL_SUPPRESSION_DAYS * DAY_MS : null,
    denials: count,
    canRetry: true,
  }
}

/** Rule 4: a denial leaves a usable state, not a dead button. */
export function deniedClipState(): { available: false; template: string; retryPath: true } {
  return { available: false, template: 'capture.a11y.access.denied', retryPath: true }
}
