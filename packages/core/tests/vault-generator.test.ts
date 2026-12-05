import { describe, expect, it } from 'vitest'

import {
  DEFAULT_PASSWORD_LENGTH,
  GENERATOR_LIMITS,
  HISTORY_KEEP,
  LOOK_ALIKES,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  PENDING_CHANGE_REMINDER_DAYS,
  VALUE_MASKED_AFTER_MS,
  WORDLIST_SIZE,
  checkValue,
  generatedKey,
  generatorLimits,
  lengthAllowed,
  passphrase,
  passwordAlphabet,
  passwordDefaults,
  pendingChange,
  randomnessSource,
  saveGenerated,
  sourceFailure,
  typedValueCheckedSameWay,
} from '../src/private-vault/generator'

describe('randomness comes from the platform', () => {
  it('uses the platform source, masks the value and never logs it', () => {
    const source = randomnessSource({ sourceAvailable: true })
    expect(source.source).toBe('platformCryptoRandom')
    expect(source.ownGenerator).toBe(false)
    expect(source.generalPurposeRandomUsed).toBe(false)
    expect(source.rejectionSampling).toBe(true)
    expect(source.masksAfterMs).toBe(VALUE_MASKED_AFTER_MS)
    expect(source.logged).toBe(false)
  })

  it('stops with an error and no value when the source fails', () => {
    expect(randomnessSource({ sourceAvailable: false }).showsValue).toBe(false)
    expect(sourceFailure()).toEqual({
      stops: true,
      showsValue: false,
      error: { key: 'vault.gen.noSource' },
    })
  })
})

describe('length and character sets', () => {
  it('defaults to twenty characters of mixed kinds, remembered per item', () => {
    expect(DEFAULT_PASSWORD_LENGTH).toBe(20)
    const defaults = passwordDefaults()
    expect(defaults.length).toBe(20)
    expect(defaults.sets).toEqual({ lower: true, upper: true, digits: true, symbols: true })
    expect(defaults.rememberedPerItem).toBe(true)
    expect(defaults.globalHabit).toBe(false)
  })

  it('allows eight to a hundred and twenty eight characters', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8)
    expect(MAX_PASSWORD_LENGTH).toBe(128)
    expect(lengthAllowed(8)).toBe(true)
    expect(lengthAllowed(128)).toBe(true)
    expect(lengthAllowed(7)).toBe(false)
    expect(lengthAllowed(129)).toBe(false)
  })

  it('builds an alphabet with every chosen set and can drop look alike characters', () => {
    const all = passwordAlphabet({
      sets: { lower: true, upper: true, digits: true, symbols: false },
      excludeLookAlikes: false,
    })
    expect(all.everySetPresent).toBe(true)
    const noAlikes = passwordAlphabet({
      sets: { lower: true, upper: true, digits: true, symbols: false },
      excludeLookAlikes: true,
    })
    for (const character of LOOK_ALIKES) {
      expect(noAlikes.alphabet).not.toContain(character)
    }
  })
})

describe('word based passphrases', () => {
  it('shows about seventy seven bits for six words from a list of seven thousand seven hundred and seventy six', () => {
    expect(WORDLIST_SIZE).toBe(7776)
    const phrase = passphrase({
      words: 6,
      listSize: WORDLIST_SIZE,
      separator: '-',
      capitalise: false,
    })
    expect(phrase.bits).toBeGreaterThan(76)
    expect(phrase.bits).toBeLessThan(78)
    expect(phrase.listBundled).toBe(true)
    expect(phrase.otherLanguageIsSeparateList).toBe(true)
  })
})

describe('checking a made value', () => {
  it('draws again on a common value and never sends the value away', () => {
    const common = checkValue({ value: 'password', onCommonList: true, entropyBits: 90 })
    expect(common.strength).toBe('weak')
    expect(common.redraws).toBe(true)
    expect(common.sentAway).toBe(false)
    expect(common.revealsValue).toBe(false)
  })

  it('grades strength by bits without revealing anything', () => {
    expect(checkValue({ value: 'x', onCommonList: false, entropyBits: 90 }).strength).toBe('strong')
    expect(checkValue({ value: 'x', onCommonList: false, entropyBits: 60 }).strength).toBe('ok')
    expect(checkValue({ value: 'x', onCommonList: false, entropyBits: 20 }).strength).toBe('weak')
    expect(typedValueCheckedSameWay()).toEqual({ sameCheck: true, sentAway: false })
  })
})

describe('saving to an item', () => {
  it('writes and encrypts in one step, keeps five values and clears at close', () => {
    expect(HISTORY_KEEP).toBe(5)
    const saved = saveGenerated({ replaced: true, historyCount: 2 })
    expect(saved.writesField).toBe(true)
    expect(saved.encrypts).toBe(true)
    expect(saved.oldKeptInHistory).toBe(true)
    expect(saved.historyKept).toBe(3)
    expect(saved.clearedAtClose).toBe(true)
    expect(saveGenerated({ replaced: false, historyCount: 9 }).historyKept).toBe(5)
  })
})

describe('old values and a changed site', () => {
  it('keeps the old value until the change is marked done and reminds after a week', () => {
    expect(PENDING_CHANGE_REMINDER_DAYS).toBe(7)
    const pending = pendingChange({ daysPending: 8, markedDone: false })
    expect(pending.keepsOldValue).toBe(true)
    expect(pending.showsBothValues).toBe(true)
    expect(pending.newValueMasked).toBe(true)
    expect(pending.reminder).toEqual({ key: 'vault.gen.changePending' })
    expect(pendingChange({ daysPending: 8, markedDone: true }).keepsOldValue).toBe(false)
    expect(pendingChange({ daysPending: 2, markedDone: false }).reminder).toBeNull()
  })
})

describe('keys for other uses', () => {
  it('is labelled, masked and exported only with a confirm', () => {
    const key = generatedKey({ bytes: 32, confirmExport: false })
    expect(key.fromSecureSource).toBe(true)
    expect(key.shownCoded).toBe(true)
    expect(key.masked).toBe(true)
    expect(key.keptAfterCloseUnlessSaved).toBe(false)
    expect(key.exported).toBe(false)
    expect(key.checksWhereUsed).toBe(false)
    expect(generatedKey({ bytes: 32, confirmExport: true }).exported).toBe(true)
  })
})

describe('what a generator cannot promise', () => {
  it('states six limits', () => {
    expect(GENERATOR_LIMITS).toHaveLength(6)
    expect(generatorLimits()).toEqual([...GENERATOR_LIMITS])
    expect(GENERATOR_LIMITS).toContain('aGeneratorCannotBeBetterThanThePlatformRandomness')
    expect(GENERATOR_LIMITS).toContain('aGeneratorCannotUpdateASite')
  })
})
