/**
 * One time codes kept in the vault (spec 27.28, ENC-1220..1227).
 *
 * A code seed is a secret field, and the six digit code is computed on the
 * device from the seed and the time with a standard algorithm on a thirty
 * second step. This module states the contract around that computation: the
 * step maths, the clock check, adding a seed, backup codes, a one time reading
 * and what a screen reader gets. The computation itself belongs to the crypto
 * slice; nothing here hashes a seed.
 */

export const CODE_STEP_SECONDS = 30
export const CLOCK_WARN_SECONDS = 20
export const BACKUP_CODE_REMINDER_BELOW = 3

export const CODE_LIMITS = [
  'aCodeSeedCannotBeSaferThanTheVaultAroundIt',
  'aCodeSeedCannotRotateItselfAtASite',
  'aCodeSeedCannotStopACodeBeingSeen',
  'aCodeSeedCannotFixAWrongClock',
  'aCodeSeedCannotProtectASharedReading',
  'aCodeSeedCannotRecoverALostSite',
] as const

export function codeLimits(): readonly string[] {
  return CODE_LIMITS
}

/** ENC-1220: a seed is a secret field and the code is computed on the device. */
export function codeContract(): {
  stepSeconds: number
  algorithm: 'standardTimeBased'
  digits: 6
  computedOn: 'device'
  seedShownAfterSave: false
  shownWithCountdown: true
  logged: false
  copiedAutomatically: false
} {
  return {
    stepSeconds: CODE_STEP_SECONDS,
    algorithm: 'standardTimeBased',
    digits: 6,
    computedOn: 'device',
    seedShownAfterSave: false,
    shownWithCountdown: true,
    logged: false,
    copiedAutomatically: false,
  }
}

export function codeStep(input: { now: number }): {
  counter: number
  secondsLeft: number
  stepSeconds: number
} {
  const stepMs = CODE_STEP_SECONDS * 1000
  const counter = Math.floor(input.now / stepMs)
  const secondsLeft = CODE_STEP_SECONDS - Math.floor((input.now % stepMs) / 1000)
  return { counter, secondsLeft, stepSeconds: CODE_STEP_SECONDS }
}

/** ENC-1221: a clock off by more than twenty seconds warns, and offline says so. */
export function clockCheck(input: {
  online: boolean
  serverNow: number | null
  deviceNow: number
}): {
  checked: boolean
  offsetSeconds: number | null
  warns: boolean
  warning: { key: 'vault.code.clockOff'; settingsLink: true } | null
  offlineNotice: { key: 'vault.code.clockUnknown' } | null
  changesClock: false
} {
  if (!input.online || input.serverNow === null) {
    return {
      checked: false,
      offsetSeconds: null,
      warns: false,
      warning: null,
      offlineNotice: { key: 'vault.code.clockUnknown' },
      changesClock: false,
    }
  }
  const offsetSeconds = Math.round((input.deviceNow - input.serverNow) / 1000)
  const warns = Math.abs(offsetSeconds) > CLOCK_WARN_SECONDS
  return {
    checked: true,
    offsetSeconds,
    warns,
    warning: warns ? { key: 'vault.code.clockOff', settingsLink: true } : null,
    offlineNotice: null,
    changesClock: false,
  }
}

/** ENC-1222: adding a seed by scan or by typing. */
export function addSeed(input: { source: 'scan' | 'typed'; seedValid: boolean }): {
  accepted: boolean
  inMemoryOnly: boolean
  frameKept: false
  showsFirstCodeToConfirm: true
  invalidRefused: boolean
} {
  return {
    accepted: input.seedValid,
    inMemoryOnly: input.source === 'scan',
    frameKept: false,
    showsFirstCodeToConfirm: true,
    invalidRefused: !input.seedValid,
  }
}

/** ENC-1223: backup codes are a list with used marks, shown one at a time. */
export type BackupCode = { value: string; used: boolean }

export function backupCodes(input: { codes: readonly BackupCode[]; revealIndex: number }): {
  revealed: string | null
  otherValuesInView: false
  unused: number
  reminder: { key: 'vault.code.makeMoreBackupCodes' } | null
  usedMarkRemoves: false
} {
  const unused = input.codes.filter((code) => !code.used).length
  const revealed = input.codes[input.revealIndex]
  return {
    revealed: revealed ? revealed.value : null,
    otherValuesInView: false,
    unused,
    reminder:
      unused < BACKUP_CODE_REMINDER_BELOW ? { key: 'vault.code.makeMoreBackupCodes' } : null,
    usedMarkRemoves: false,
  }
}

/** ENC-1224: a code can be read once for another person and carries no seed. */
export function shareReading(input: { now: number; readAt: number }): {
  carriesSeed: false
  expiresWithStep: boolean
  warnsReusableWithinStep: true
  codeSeenIsCodeKnown: true
} {
  const sameStep =
    Math.floor(input.now / (CODE_STEP_SECONDS * 1000)) ===
    Math.floor(input.readAt / (CODE_STEP_SECONDS * 1000))
  return {
    carriesSeed: false,
    expiresWithStep: !sameStep,
    warnsReusableWithinStep: true,
    codeSeenIsCodeKnown: true,
  }
}

/** ENC-1225: seeds on a lost device. */
export function lostDeviceSeeds(input: { deviceWasUnlocked: boolean }): {
  saysRotationMayBeNeeded: boolean
  listsSites: true
  listHoldsSeeds: false
  marksToRotate: boolean
  rotatesAtSite: false
} {
  return {
    saysRotationMayBeNeeded: input.deviceWasUnlocked,
    listsSites: true,
    listHoldsSeeds: false,
    marksToRotate: input.deviceWasUnlocked,
    rotatesAtSite: false,
  }
}

/** ENC-1226: a screen reader reads the code only when asked. */
export function screenReader(input: { asked: boolean }): {
  announcesLabelOnly: boolean
  readsDigitByDigit: boolean
  readsTimeLeft: boolean
  codeInTree: boolean
  announcesOnRefresh: false
} {
  return {
    announcesLabelOnly: !input.asked,
    readsDigitByDigit: input.asked,
    readsTimeLeft: input.asked,
    codeInTree: input.asked,
    announcesOnRefresh: false,
  }
}
