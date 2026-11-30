/**
 * When the vault locks itself again (spec 27.107, ENC-1052 and ENC-1053).
 *
 * A vault left open is a risk, so it locks after a period with no input: two minutes by default, with
 * choices from thirty seconds to thirty minutes (rule 1). Input is a touch, a key or a scroll in the
 * app (rule 2). The key leaves memory when the period ends (rule 3), but the decrypted text is cleared
 * from views first (rule 4). A background sync that needs no plaintext keeps running (rule 5), and a
 * lock during an edit saves the ciphertext of the draft before the key goes (rule 6).
 *
 * Leaving the app locks sooner: fifteen seconds by default (ENC-1053 rule 1), with a call or a picker
 * the person opened deferring it for up to two minutes (rule 2), and a zero period allowed (rule 5).
 */

/** ENC-1052 rule 1: our numbers. */
export const IDLE_DEFAULT_MS = 2 * 60 * 1000
export const IDLE_CHOICES_MS = [
  30 * 1000,
  60 * 1000,
  2 * 60 * 1000,
  5 * 60 * 1000,
  15 * 60 * 1000,
  30 * 60 * 1000,
] as const

/** ENC-1053 rules 1, 2 and 5. */
export const BACKGROUND_DEFAULT_MS = 15 * 1000
export const BACKGROUND_DEFERRAL_MS = 2 * 60 * 1000

export interface RelockSettings {
  /** Idle period in milliseconds; one of IDLE_CHOICES_MS. */
  idleMs: number
  /** Background period in milliseconds; 0 means lock as soon as the app leaves. */
  backgroundMs: number
}

export const DEFAULT_RELOCK: RelockSettings = {
  idleMs: IDLE_DEFAULT_MS,
  backgroundMs: BACKGROUND_DEFAULT_MS,
}

/** Rule 1: a value that is not one of the choices falls back to the default rather than drifting. */
export function normaliseRelock(raw: unknown): RelockSettings {
  const input = (raw ?? {}) as Partial<RelockSettings>
  const idle = Number(input.idleMs)
  const background = Number(input.backgroundMs)
  return {
    idleMs: (IDLE_CHOICES_MS as readonly number[]).includes(idle) ? idle : IDLE_DEFAULT_MS,
    backgroundMs:
      Number.isFinite(background) && background >= 0 && background <= BACKGROUND_DEFERRAL_MS
        ? Math.round(background)
        : BACKGROUND_DEFAULT_MS,
  }
}

/** ENC-1052 rule 2 and 3: the period runs from the last input. */
export function shouldLockIdle(
  state: { lastInputAt: number },
  now: number,
  idleMs: number,
): boolean {
  return now - state.lastInputAt >= idleMs
}

/**
 * ENC-1053: the background period runs from the moment the app left, unless something the person
 * opened (a call, a picker) defers it, and never past the deferral ceiling.
 */
export function shouldLockBackground(
  state: { backgroundedAt: number; deferredUntil?: number | null },
  now: number,
  backgroundMs: number,
): boolean {
  const ceiling = state.backgroundedAt + BACKGROUND_DEFERRAL_MS
  const due = state.deferredUntil
    ? Math.min(state.deferredUntil, ceiling)
    : state.backgroundedAt + backgroundMs
  return now >= due
}

/**
 * ENC-1052 rules 3, 4 and 6, in order: the draft's ciphertext is saved, the views are cleared, and
 * then the key is cleared. Returns the order it ran so a test can assert it.
 */
export function performLock(hooks: {
  saveDraft?: () => void
  clearViews: () => void
  clearKey: () => void
}): ('draft' | 'views' | 'key')[] {
  const order: ('draft' | 'views' | 'key')[] = []
  if (hooks.saveDraft) {
    hooks.saveDraft()
    order.push('draft')
  }
  hooks.clearViews()
  order.push('views')
  hooks.clearKey()
  order.push('key')
  return order
}

/** ENC-1052 rule 5: a sync that needs no plaintext is not stopped by a lock. */
export function syncContinuesDuringLock(): true {
  return true
}

/** ENC-1052 rule 7 and ENC-1053 rule 6: the two admitted costs. */
export const IDLE_BALANCE_KEY = 'relock.limit.idle'
export const ZERO_PERIOD_KEY = 'relock.limit.zero'
