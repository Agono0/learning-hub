/**
 * Making a new password or key inside the vault (spec 27.28, ENC-1212..1219).
 *
 * Every generated value comes from the platform's cryptographic random source,
 * never from the vault's own generator, and the value is checked on the device
 * against a bundled list before it is offered. Nothing here draws randomness or
 * hashes anything: the caller supplies the source, and this module states the
 * lengths, the sets, the strength in bits and what happens to a value after it
 * is shown.
 */

export const DEFAULT_PASSWORD_LENGTH = 20
export const MIN_PASSWORD_LENGTH = 8
export const MAX_PASSWORD_LENGTH = 128
export const VALUE_MASKED_AFTER_MS = 15_000
export const HISTORY_KEEP = 5
export const PENDING_CHANGE_REMINDER_DAYS = 7

export const GENERATOR_LIMITS = [
  'aGeneratorCannotBeBetterThanThePlatformRandomness',
  'aGeneratorCannotGuessASiteRules',
  'aGeneratorCannotHoldEveryWeakValue',
  'aGeneratorCannotMakeAHandChosenPhraseStrong',
  'aGeneratorCannotUpdateASite',
  'aGeneratorCannotCheckWhereAKeyIsUsed',
] as const

export function generatorLimits(): readonly string[] {
  return GENERATOR_LIMITS
}

/** ENC-1212: randomness comes from the platform. */
export function randomnessSource(input: { sourceAvailable: boolean }): {
  source: 'platformCryptoRandom'
  ownGenerator: false
  generalPurposeRandomUsed: false
  showsValue: boolean
  masksAfterMs: number
  logged: false
  rejectionSampling: true
} {
  return {
    source: 'platformCryptoRandom',
    ownGenerator: false,
    generalPurposeRandomUsed: false,
    showsValue: input.sourceAvailable,
    masksAfterMs: VALUE_MASKED_AFTER_MS,
    logged: false,
    rejectionSampling: true,
  }
}

export function sourceFailure(): {
  stops: true
  showsValue: false
  error: { key: 'vault.gen.noSource' }
} {
  return { stops: true, showsValue: false, error: { key: 'vault.gen.noSource' } }
}

/** ENC-1213: length and character sets. */
export type CharSets = { lower: boolean; upper: boolean; digits: boolean; symbols: boolean }

export const LOOK_ALIKES = 'Il1O0o'

export function passwordDefaults(): {
  length: number
  sets: CharSets
  rememberedPerItem: true
  globalHabit: false
} {
  return {
    length: DEFAULT_PASSWORD_LENGTH,
    sets: { lower: true, upper: true, digits: true, symbols: true },
    rememberedPerItem: true,
    globalHabit: false,
  }
}

export function lengthAllowed(length: number): boolean {
  return length >= MIN_PASSWORD_LENGTH && length <= MAX_PASSWORD_LENGTH
}

export function passwordAlphabet(input: { sets: CharSets; excludeLookAlikes: boolean }): {
  alphabet: string
  everySetPresent: true
} {
  const parts: string[] = []
  if (input.sets.lower) parts.push('abcdefghijklmnopqrstuvwxyz')
  if (input.sets.upper) parts.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
  if (input.sets.digits) parts.push('0123456789')
  if (input.sets.symbols) parts.push('!#$%&()*+,-./:;<=>?@[]^_{|}~')
  let alphabet = parts.join('')
  if (input.excludeLookAlikes) {
    alphabet = [...alphabet].filter((character) => !LOOK_ALIKES.includes(character)).join('')
  }
  return { alphabet, everySetPresent: true }
}

/** ENC-1214: a word based passphrase with its strength in bits. */
export const WORDLIST_SIZE = 7776

export function passphrase(input: {
  words: number
  listSize: number
  separator: string
  capitalise: boolean
}): {
  bits: number
  separator: string
  capitalise: boolean
  listBundled: true
  otherLanguageIsSeparateList: true
} {
  const bits = Math.round(input.words * Math.log2(input.listSize) * 10) / 10
  return {
    bits,
    separator: input.separator,
    capitalise: input.capitalise,
    listBundled: true,
    otherLanguageIsSeparateList: true,
  }
}

/** ENC-1215: a made value is checked on the device and never sent away. */
export type Strength = 'weak' | 'ok' | 'strong'

export function checkValue(input: { value: string; onCommonList: boolean; entropyBits: number }): {
  strength: Strength
  redraws: boolean
  sentAway: false
  revealsValue: false
} {
  if (input.onCommonList) {
    return { strength: 'weak', redraws: true, sentAway: false, revealsValue: false }
  }
  const strength: Strength =
    input.entropyBits >= 80 ? 'strong' : input.entropyBits >= 50 ? 'ok' : 'weak'
  return { strength, redraws: strength === 'weak', sentAway: false, revealsValue: false }
}

export function typedValueCheckedSameWay(): { sameCheck: true; sentAway: false } {
  return { sameCheck: true, sentAway: false }
}

/** ENC-1216: saving to an item, and clearing an unsaved value at close. */
export function saveGenerated(input: { replaced: boolean; historyCount: number }): {
  writesField: true
  encrypts: true
  oldKeptInHistory: boolean
  historyKept: number
  clearedAtClose: true
} {
  return {
    writesField: true,
    encrypts: true,
    oldKeptInHistory: input.replaced,
    historyKept: Math.min(HISTORY_KEEP, input.historyCount + (input.replaced ? 1 : 0)),
    clearedAtClose: true,
  }
}

/** ENC-1217: a pending change keeps the old value until the person marks it done. */
export function pendingChange(input: { daysPending: number; markedDone: boolean }): {
  keepsOldValue: boolean
  showsBothValues: boolean
  newValueMasked: true
  reminder: { key: 'vault.gen.changePending' } | null
} {
  return {
    keepsOldValue: !input.markedDone,
    showsBothValues: !input.markedDone,
    newValueMasked: true,
    reminder:
      !input.markedDone && input.daysPending >= PENDING_CHANGE_REMINDER_DAYS
        ? { key: 'vault.gen.changePending' }
        : null,
  }
}

/** ENC-1218: keys for other uses, labelled and exported only with a confirm. */
export function generatedKey(input: { bytes: number; confirmExport: boolean }): {
  fromSecureSource: true
  shownCoded: true
  masked: true
  keptAfterCloseUnlessSaved: false
  labelled: true
  exported: boolean
  checksWhereUsed: false
} {
  return {
    fromSecureSource: true,
    shownCoded: true,
    masked: true,
    keptAfterCloseUnlessSaved: false,
    labelled: true,
    exported: input.bytes > 0 && input.confirmExport,
    checksWhereUsed: false,
  }
}
