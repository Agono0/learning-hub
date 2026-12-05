/**
 * Guided recovery when nobody can read the data (spec 27.15, ENC-142, ENC-145, ENC-146).
 *
 * Support walks the person through the remaining options and says plainly that the
 * contents cannot be recovered without the key. Support never asks for a copy of the
 * encrypted data and never asks the person to read a key aloud.
 */

export const RECOVERY_STEPS = [
  'confirm_the_key_is_not_reachable',
  'try_a_second_device_with_an_approved_join',
  'offer_a_reset_that_deletes_the_old_ciphertext',
] as const

export const KEY_STORAGE_PLACES = [
  'a password manager',
  'a printed copy',
  'a photo of the screen taken at setup',
  'a note in a safe',
] as const

export const UNLOCK_TRIAGE = [
  'locked',
  'wrong_key',
  'corrupt',
  'unsupported_version',
  'missing_device_key',
  'quota',
] as const

/** ENC-142: the recovery script and what it says plainly. */
export function recoveryScript(input: { typedConfirmation: boolean }): {
  steps: readonly string[]
  saysTheContentsCannotBeRecovered: true
  softensItWithTryAgainLater: false
  asksForACopyOfTheData: false
  resetNeedsATypedConfirmation: true
  resetAllowed: boolean
  resetRecordedWithTheActor: boolean
  offersTheBundleAfterwards: true
} {
  return {
    steps: RECOVERY_STEPS,
    saysTheContentsCannotBeRecovered: true,
    softensItWithTryAgainLater: false,
    asksForACopyOfTheData: false,
    resetNeedsATypedConfirmation: true,
    resetAllowed: input.typedConfirmation,
    resetRecordedWithTheActor: input.typedConfirmation,
    offersTheBundleAfterwards: true,
  }
}

/** ENC-145: where a person may have kept the key, and what support never asks. */
export function keyGuidance(input: { rejectedTwice: boolean }): {
  places: readonly string[]
  asksThePersonToReadItAloud: false
  asksForAPasteOrAPhoto: false
  verificationHappensOnThePersonsScreen: true
  movesToTheRecoveryScript: boolean
  nextStepIsANewUnlockMethod: boolean
} {
  return {
    places: KEY_STORAGE_PLACES,
    asksThePersonToReadItAloud: false,
    asksForAPasteOrAPhoto: false,
    verificationHappensOnThePersonsScreen: true,
    movesToTheRecoveryScript: input.rejectedTwice,
    nextStepIsANewUnlockMethod: !input.rejectedTwice,
  }
}

/** ENC-146: each unlock error code leads to one path. */
export function triage(input: { code: string }): {
  path: string
  onePathOnly: true
  saysItIsNotAFault: boolean
  saysDoNotReset: boolean
} {
  const paths: Record<string, string> = {
    locked: 'no_action_it_is_not_a_fault',
    wrong_key: 'recovery_key_then_a_second_device',
    corrupt: 'restore_or_interrupted_write_then_reset',
    unsupported_version: 'update_the_app',
    missing_device_key: 'join_or_recovery',
    quota: 'storage_settings',
  }
  const path = paths[input.code] ?? 'unknown_code'
  return {
    path,
    onePathOnly: true,
    saysItIsNotAFault: input.code === 'locked' || input.code === 'quota',
    saysDoNotReset: input.code === 'unsupported_version',
  }
}
