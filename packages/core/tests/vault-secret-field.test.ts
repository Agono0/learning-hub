import { describe, expect, it } from 'vitest'
import {
  FIELD_HIDE_SECONDS,
  FIELD_PEOPLE_CAP,
  FIELD_VERSION_CAP,
  SECRET_FIELD_LIMITS,
  fieldAndSearch,
  fieldExport,
  fieldInSupportSession,
  fieldOnWeakDevice,
  fieldValueChange,
  forgottenField,
  revealField,
  secretField,
  secretFieldLimits,
  whoMayReveal,
} from '../src/private-vault'

describe('secret field limits', () => {
  it('states the six things a secret field cannot promise', () => {
    expect(secretFieldLimits()).toEqual(SECRET_FIELD_LIMITS)
    expect(SECRET_FIELD_LIMITS.length).toBe(6)
    expect(SECRET_FIELD_LIMITS).toContain('cannotBeSearched')
  })

  it('returns the same list on every call', () => {
    expect(secretFieldLimits()).toBe(SECRET_FIELD_LIMITS)
  })
})

describe('secretField', () => {
  it('encrypts again under a field key wrapped for revealers only', () => {
    const field = secretField({ fieldType: 'password' })
    expect(field.encryptedAgainUnderAFieldKey).toBe(true)
    expect(field.fieldKeyWrappedForRevealersOnly).toBe(true)
    expect(field.derivedWithAPerFieldSalt).toBe(true)
    expect(field.fieldTypes).toEqual(['password', 'accountNumber', 'note'])
  })

  it('shows a label and a coarse band and never an exact count', () => {
    const field = secretField({ fieldType: 'accountNumber' })
    expect(field.showsLabelAndACoarseLengthBand).toBe(true)
    expect(field.exactCharacterCountShown).toBe(false)
    expect(field.appearsInAPreviewOrSnippet).toBe(false)
  })
})

describe('revealField', () => {
  it('shows the button only with the field key and hides after thirty seconds', () => {
    expect(revealField({ hasTheFieldKey: true }).buttonShown).toBe(true)
    expect(revealField({ hasTheFieldKey: false }).buttonShown).toBe(false)
    expect(FIELD_HIDE_SECONDS).toBe(30)
    expect(revealField({ hasTheFieldKey: true }).valueVisibleSeconds).toBe(30)
    expect(revealField({ hasTheFieldKey: true }).timerCanBeTurnedOff).toBe(false)
  })

  it('records the person and label and never the value', () => {
    const reveal = revealField({ hasTheFieldKey: true })
    expect(reveal.recordsPersonItemLabelAndTime).toBe(true)
    expect(reveal.recordHoldsTheValueOrAHash).toBe(false)
    expect(reveal.copyRecordedSeparately).toBe(true)
    expect(reveal.ownerSeesACountAndAdminsSeeNames).toBe(true)
  })
})

describe('whoMayReveal', () => {
  it('keeps revealing separate from reading', () => {
    expect(
      whoMayReveal({
        peopleOnTheField: 2,
        personAddedToTheItemOnly: false,
        actorHasEditRights: true,
      }).mayReveal,
    ).toBe(true)
    const newReader = whoMayReveal({
      peopleOnTheField: 2,
      personAddedToTheItemOnly: true,
      actorHasEditRights: false,
    })
    expect(newReader.mayReveal).toBe(false)
    expect(newReader.newReaderCannotRevealUntilAdded).toBe(true)
  })

  it('caps the list at fifty and never revokes a value already revealed', () => {
    expect(FIELD_PEOPLE_CAP).toBe(50)
    const field = whoMayReveal({
      peopleOnTheField: 3,
      personAddedToTheItemOnly: false,
      actorHasEditRights: true,
    })
    expect(field.peopleCap).toBe(50)
    expect(field.removalRevokesAValueAlreadyRevealed).toBe(false)
    expect(field.additionRecorded).toBe(true)
  })
})

describe('fieldExport', () => {
  it('leaves the value out by default', () => {
    const plain = fieldExport({
      includeSecrets: false,
      secondConfirmation: false,
      hasTheFieldKey: true,
    })
    expect(plain.includesTheValue).toBe(false)
    expect(plain.defaultReplacesTheValueWithALabel).toBe(true)
    expect(plain.writtenInPlaintext).toBe(false)
  })

  it('needs a second confirmation and encrypts to the recipient when included', () => {
    const asked = fieldExport({
      includeSecrets: true,
      secondConfirmation: false,
      hasTheFieldKey: true,
    })
    expect(asked.includesTheValue).toBe(false)
    expect(asked.needsASecondConfirmation).toBe(true)
    const included = fieldExport({
      includeSecrets: true,
      secondConfirmation: true,
      hasTheFieldKey: true,
    })
    expect(included.includesTheValue).toBe(true)
    expect(included.encryptedToTheRecipient).toBe(true)
    expect(included.recordsWhoHowManyAndToWhom).toBe(true)
  })

  it('hides the option from someone without the field key', () => {
    expect(
      fieldExport({ includeSecrets: true, secondConfirmation: true, hasTheFieldKey: false })
        .includesTheValue,
    ).toBe(false)
    expect(
      fieldExport({ includeSecrets: true, secondConfirmation: true, hasTheFieldKey: false })
        .optionShownWithoutTheKey,
    ).toBe(false)
  })
})

describe('fieldAndSearch', () => {
  it('is never indexed by value but is findable by label', () => {
    const search = fieldAndSearch()
    expect(search.indexed).toBe(false)
    expect(search.excludedByFieldType).toBe(true)
    expect(search.foundByTheSecretValue).toBe(false)
    expect(search.searchableByLabelOrTitleOrBody).toBe(true)
    expect(search.exclusionAppliedOnRebuild).toBe(true)
  })
})

describe('fieldValueChange', () => {
  it('writes a new version with a new key and keeps the old one', () => {
    const change = fieldValueChange({ changes: 3 })
    expect(change.writesANewFieldVersion).toBe(true)
    expect(change.keepsTheOldVersionsKey).toBe(true)
    expect(change.oldValueStaysRevealableToTheOldList).toBe(true)
    expect(change.showsOldValues).toBe(false)
  })

  it('caps versions at twenty and destroys the oldest key beyond that', () => {
    expect(FIELD_VERSION_CAP).toBe(20)
    expect(fieldValueChange({ changes: 20 }).oldestKeyDestroyedBeyondTheCap).toBe(false)
    expect(fieldValueChange({ changes: 21 }).oldestKeyDestroyedBeyondTheCap).toBe(true)
  })
})

describe('fieldOnWeakDevice', () => {
  it('uses the key store when present and the pin route when not', () => {
    expect(fieldOnWeakDevice({ keyStorePresent: true }).wrapsInTheKeyStore).toBe(true)
    const weak = fieldOnWeakDevice({ keyStorePresent: false })
    expect(weak.wrapsWithThePinRoute).toBe(true)
    expect(weak.routeIsTheSameAsTheVaultKey).toBe(true)
    expect(weak.writesTheValueToACache).toBe(false)
  })

  it('still hides after thirty seconds and rewraps when a store appears', () => {
    const weak = fieldOnWeakDevice({ keyStorePresent: false })
    expect(weak.hidesAfterSeconds).toBe(30)
    expect(weak.statesTheProtectionLevelInOneLine).toBe(true)
    expect(weak.rewrapsWhenAStoreAppears).toBe(true)
  })
})

describe('fieldInSupportSession', () => {
  it('keeps the field away from support and says so on the consent screen', () => {
    const session = fieldInSupportSession()
    expect(session.consentScreenSaysSupportCannotSeeIt).toBe(true)
    expect(session.wrappedForAnySupportRole).toBe(false)
    expect(session.supportTokenCanFetchTheFieldKey).toBe(false)
    expect(session.supportSeesThatItExistsAndItsLabel).toBe(true)
  })

  it('leaves reading the value aloud to the person', () => {
    expect(fieldInSupportSession().personCanReadItAloudThemselves).toBe(true)
    expect(fieldInSupportSession().consentAvailableInHelpAfterwards).toBe(true)
  })
})

describe('forgottenField', () => {
  it('has no recovery and lets the owner re-add without learning the value', () => {
    const forgotten = forgottenField({ ownerHoldsTheFieldKey: true, devicesHoldingTheKey: 2 })
    expect(forgotten.recoverable).toBe(false)
    expect(forgotten.ownerCanReAddThePerson).toBe(true)
    expect(forgotten.ownerLearnsTheValue).toBe(false)
    expect(forgotten.reAddNeedsTheOwnerToHoldTheKey).toBe(true)
  })

  it('is unreadable forever when no device holds the key', () => {
    expect(
      forgottenField({ ownerHoldsTheFieldKey: false, devicesHoldingTheKey: 0 })
        .unreadableForeverWithoutAnyDevice,
    ).toBe(true)
    expect(
      forgottenField({ ownerHoldsTheFieldKey: false, devicesHoldingTheKey: 1 })
        .ownerCanReAddThePerson,
    ).toBe(false)
  })
})
