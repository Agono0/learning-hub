/**
 * @file lock.ts
 * @description The app lock and how long it waits (spec 16.28 LKS-001 and 16.59 TMP-004).
 *
 * Both entries describe one thing: an optional lock that asks for device authentication after the app
 * has been in the background for a chosen time. LKS-001 owns what the lock is, TMP-004 owns the choice
 * of delay, and the spec asks for two modules (`privacy/lock.ts` and `time/lock.ts`) with the same test
 * file name. One owner is built here instead, at the privacy path, and both baselines point at it.
 *
 * The decisions it makes: the lock is off until the reader turns it on; the delays are immediately, one,
 * five and fifteen minutes, plus a "never" that is a real choice with a note rather than a missing
 * setting; authentication is the platform's own prompt and never a PIN we store, with the platform
 * passcode as the fallback when the biometric prompt fails; a locked app hides its content in the
 * switcher; audio and reminders keep running while it is locked; and locking never costs the reader a
 * draft.
 *
 * The delay is stored per device, not per account: the same account on a shared tablet should not be
 * locked the way the reader's own phone is. The wording is catalog keys in
 * `packages/core/src/i18n/catalogs/lanes/a16-privacy-lock.ts`.
 */

import type { Translator } from '../i18n'

/** The choice a reader makes, and the default until they make one. */
export type LockDelay = 'off' | 'immediately' | '1m' | '5m' | '15m' | 'never'

/** The delay options, in the order the setting shows them. */
export const LOCK_DELAYS: readonly LockDelay[] = ['off', 'immediately', '1m', '5m', '15m', 'never']

/** Off until the reader turns it on (LKS-001 rule 1). */
export const DEFAULT_LOCK_DELAY: LockDelay = 'off'

/** The setting belongs to this device, not to the account (TMP-004 rule 5). */
export const LOCK_SETTING_SCOPE = 'device'

const MINUTE = 60_000

/** How long the app may sit in the background before the lock shows; null means it does not lock on time. */
export function lockDelayMs(delay: LockDelay): number | null {
  switch (delay) {
    case 'off':
    case 'never':
      return null
    case 'immediately':
      return 0
    case '1m':
      return MINUTE
    case '5m':
      return 5 * MINUTE
    case '15m':
      return 15 * MINUTE
  }
}

/** True when the lock is on at all (LKS-001 rule 1). */
export function isLockEnabled(delay: LockDelay): boolean {
  return delay !== 'off'
}

/**
 * The note the setting shows beside a choice, or null when the choice needs no explanation (TMP-004
 * rule 2). "Never" is the one that needs it: it still locks, it just never does so on a timer, and a
 * reader who thinks it means "no lock" would be wrong about what protects their screen.
 */
export function delayNote(delay: LockDelay, t: Translator): string | null {
  return delay === 'never' ? t.t('privacy.lock.neverNote') : null
}

/** What the lock does when it shows. */
export interface LockState {
  /** True when the app should be showing the lock now. */
  locked: boolean
  /** True when work in progress must survive the lock (TMP-004 rule 4). */
  keepDraft: boolean
  /** True when the content is hidden in the app switcher while the app is locked (LKS-001 rule 5). */
  hideInSwitcher: boolean
}

/**
 * Whether the app locks after time in the background (LKS-001 rule 2, TMP-004 rules 1 and 4).
 *
 * A draft is kept whether or not the lock shows: locking is a privacy measure, not a reason to throw
 * away what the reader was writing.
 */
export function lockState(
  delay: LockDelay,
  backgroundMs: number,
  work: { hasDraft: boolean } = { hasDraft: false },
): LockState {
  const limit = lockDelayMs(delay)
  const locked = limit !== null && backgroundMs >= limit
  return { locked, keepDraft: work.hasDraft, hideInSwitcher: locked }
}

/**
 * Which authentication the lock asks for (LKS-001 rules 3 and 4, TMP-004 rule 3).
 *
 * It is always the platform's own prompt, and the fallback is the platform passcode flow. The app never
 * stores a PIN of its own: a PIN we hold is a secret we can lose, and the platform already has a prompt
 * the reader trusts.
 */
export function authRoute(delay: LockDelay): {
  prompt: 'none' | 'platform'
  onFailure: 'platform_passcode' | 'none'
} {
  if (!isLockEnabled(delay)) return { prompt: 'none', onFailure: 'none' }
  return { prompt: 'platform', onFailure: 'platform_passcode' }
}

/** What keeps running while the app is locked (LKS-001 rule 6): audio, reminders and a study timer. */
export function continuesWhileLocked(
  kind: 'audio' | 'reminder' | 'study_timer' | 'other',
): boolean {
  return kind === 'audio' || kind === 'reminder' || kind === 'study_timer'
}
