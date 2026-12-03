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
/** A secret field inside an ordinary item (ENC-610 to ENC-619). */
import { describe, expect, it } from 'vitest'
import {
  EXPORT_WARNING_LINE,
  FIELD_PEOPLE_CAP,
  FIELD_VERSION_CAP,
  OWNER_CANNOT_SEE_LINE,
  REVEAL_HIDE_MS,
  SECRET_FIELD_LIMITS,
  SECRET_FIELD_TYPES,
  SUPPORT_CONSENT_LINE,
  addRevealPerson,
  canObtainValue,
  changeFieldValue,
  copyIsItsOwnRecord,
  createSecretField,
  currentVersion,
  destroyVersion,
  exportDecision,
  exportWithSecretsEncrypted,
  fieldKeySalt,
  fieldPeople,
  fieldRecoveryExists,
  fieldWrapRoute,
  hiddenFieldSummary,
  hideTimerCanBeTurnedOff,
  indexIncludesSecretValues,
  lengthBand,
  previewIncludesValue,
  protectionLine,
  reAddPerson,
  removeRevealPerson,
  revealField,
  revealRecordFields,
  revealRecordVisibleTo,
  rewrapOnNewKeyStore,
  searchFindsValue,
  searchableFieldText,
  secretFieldLimits,
  supportCanRevealField,
  supportSeesLabel,
  supportTokenFetchesFieldKey,
  versionSummary,
  weakDeviceCachesValue,
} from '../src/private-vault/secret-field'

const T0 = 1_700_000_000_000
const field = () =>
  createSecretField({
    fieldId: 'f1',
    itemId: 'item-1',
    label: 'Router password',
    type: 'password',
    readers: ['alice', 'bob', 'carol'],
    revealPeople: ['alice', 'bob'],
    at: T0,
  })

describe('a field inside an item (ENC-610)', () => {
  it('keeps its own key salt and a typed field', () => {
    const f = field()
    expect([...SECRET_FIELD_TYPES]).toEqual(['password', 'account_number', 'note'])
    expect(currentVersion(f).keySalt).toBe(fieldKeySalt('item-1', 'f1'))
    expect(fieldKeySalt('item-1', 'f2')).not.toBe(currentVersion(f).keySalt)
    expect(fieldPeople(f)).toEqual(['alice', 'bob'])
  })

  it('refuses a reveal person who is not a reader', () => {
    expect(() =>
      createSecretField({
        fieldId: 'f',
        itemId: 'i',
        label: 'x',
        type: 'note',
        readers: ['alice'],
        revealPeople: ['bob'],
        at: T0,
      }),
    ).toThrow(/not_a_reader/)
  })

  it('shows a coarse band and never the value in a preview', () => {
    expect(lengthBand('short')).toBe('short')
    expect(lengthBand('a'.repeat(20))).toBe('medium')
    expect(lengthBand('a'.repeat(80))).toBe('long')
    const summary = hiddenFieldSummary(field(), 'a'.repeat(20))
    expect(summary).toEqual({
      present: true,
      label: 'Router password',
      type: 'password',
      lengthBand: 'medium',
    })
    expect(JSON.stringify(summary)).not.toContain('aaaa')
    expect(previewIncludesValue()).toBe(false)
    expect(canObtainValue({ hasFieldKey: false })).toBe(false)
    expect(canObtainValue({ hasFieldKey: true })).toBe(true)
  })
})

describe('revealing (ENC-611)', () => {
  it('hides after thirty seconds and records the person, the item, the label and the time', () => {
    expect(REVEAL_HIDE_MS).toBe(30_000)
    const result = revealField(field(), { personId: 'alice', hasFieldKey: true, at: T0 })
    expect(result.ok).toBe(true)
    expect(result.hideAfterMs).toBe(30_000)
    expect(result.record).toEqual({
      personId: 'alice',
      itemId: 'item-1',
      label: 'Router password',
      at: T0,
    })
    expect(revealRecordFields(result.record!)).toEqual(['at', 'itemId', 'label', 'personId'])
    expect(hideTimerCanBeTurnedOff()).toBe(false)
    expect(copyIsItsOwnRecord()).toBe(true)
  })

  it('shows no button without the field key', () => {
    const result = revealField(field(), { personId: 'carol', hasFieldKey: false, at: T0 })
    expect(result).toEqual({ ok: false, hideAfterMs: 0, buttonShown: false, record: null })
  })

  it('shows a count to the owner, names to an admin and nothing to a reader', () => {
    expect(revealRecordVisibleTo('owner')).toBe('count')
    expect(revealRecordVisibleTo('admin')).toBe('names')
    expect(revealRecordVisibleTo('reader')).toBe('nothing')
  })
})

describe('who may reveal (ENC-612)', () => {
  it('adds a reader with edit rights and refuses without them', () => {
    const denied = addRevealPerson(field(), {
      personId: 'carol',
      readers: ['alice', 'bob', 'carol'],
      actorHasEditRight: false,
    })
    expect(denied.reason).toBe('needs_edit_right')
    const done = addRevealPerson(field(), {
      personId: 'carol',
      readers: ['alice', 'bob', 'carol'],
      actorHasEditRight: true,
    })
    expect(done.ok).toBe(true)
    expect(fieldPeople(done.field)).toEqual(['alice', 'bob', 'carol'])
    expect(
      addRevealPerson(field(), { personId: 'zoe', readers: ['alice'], actorHasEditRight: true })
        .reason,
    ).toBe('not_a_reader')
  })

  it('caps the people list at fifty', () => {
    const many = Array.from({ length: FIELD_PEOPLE_CAP }, (_, i) => `p${i}`)
    const full = createSecretField({
      fieldId: 'f',
      itemId: 'i',
      label: 'x',
      type: 'note',
      readers: [...many, 'extra'],
      revealPeople: many,
      at: T0,
    })
    expect(
      addRevealPerson(full, {
        personId: 'extra',
        readers: [...many, 'extra'],
        actorHasEditRight: true,
      }).reason,
    ).toBe('cap_reached')
  })

  it('keeps an already revealed value after a person is removed from the field', () => {
    const result = removeRevealPerson(field(), 'bob')
    expect(fieldPeople(result.field)).toEqual(['alice'])
    expect(result.helpShownOnce).toBe(true)
  })
})

describe('export and search (ENC-613, ENC-614)', () => {
  it('leaves the field out by default and needs a second confirmation to include it', () => {
    const plain = exportDecision({
      includeSecrets: false,
      hasFieldKey: true,
      confirmedTwice: false,
      fieldCount: 3,
    })
    expect(plain.includeValue).toBe(false)
    expect(plain.placeholder).toBe('[secret field]')
    expect(plain.fieldCount).toBeNull()
    const asking = exportDecision({
      includeSecrets: true,
      hasFieldKey: true,
      confirmedTwice: false,
      fieldCount: 3,
    })
    expect(asking.needsSecondConfirmation).toBe(true)
    expect(asking.includeValue).toBe(false)
    const done = exportDecision({
      includeSecrets: true,
      hasFieldKey: true,
      confirmedTwice: true,
      fieldCount: 3,
    })
    expect(done.includeValue).toBe(true)
    expect(done.fieldCount).toBe(3)
    expect(
      exportDecision({
        includeSecrets: true,
        hasFieldKey: false,
        confirmedTwice: true,
        fieldCount: 3,
      }).optionShown,
    ).toBe(false)
    expect(exportWithSecretsEncrypted()).toBe(true)
    expect(EXPORT_WARNING_LINE).toBe('vault.secret_field.export_leaves_protection')
  })

  it('never indexes or finds a secret value', () => {
    expect(indexIncludesSecretValues()).toBe(false)
    expect(searchFindsValue()).toBe(false)
    expect(searchableFieldText(field())).toBe('Router password')
  })
})

describe('a value that changes (ENC-615)', () => {
  it('writes a new version with its own key and keeps the old one', () => {
    const f = field()
    const changed = changeFieldValue(f, { actorId: 'alice', at: T0 + 1_000 })
    expect(changed.version).toBe(2)
    expect(changed.field.versions).toHaveLength(2)
    expect(currentVersion(changed.field).keySalt).not.toBe(currentVersion(f).keySalt)
    expect(changed.field.versions[0]).toEqual(f.versions[0])
    expect(versionSummary(changed.field)).toEqual({ count: 2, lastChangedAt: T0 + 1_000 })
    expect(changed.record).toEqual({ actorId: 'alice', at: T0 + 1_000, version: 2 })
  })

  it('caps the versions at twenty and destroys the oldest key with a notice', () => {
    expect(FIELD_VERSION_CAP).toBe(20)
    let f = field()
    let destroyed = false
    for (let i = 0; i < FIELD_VERSION_CAP; i++) {
      const step = changeFieldValue(f, { actorId: 'alice', at: T0 + i })
      f = step.field
      destroyed = destroyed || step.destroyedOldest
    }
    expect(f.versions).toHaveLength(FIELD_VERSION_CAP)
    expect(destroyed).toBe(true)
    const trimmed = destroyVersion(f, currentVersion(f).version)
    expect(trimmed.versions).toHaveLength(FIELD_VERSION_CAP - 1)
  })
})

describe('weak devices, support and a forgotten field (ENC-616 to ENC-618)', () => {
  it('wraps with the key store or the PIN route and states the level', () => {
    expect(fieldWrapRoute(true)).toBe('key_store')
    expect(fieldWrapRoute(false)).toBe('pin')
    expect(protectionLine('pin')).toBe('vault.secret_field.protected_by_pin_only')
    expect(protectionLine('key_store')).toBe('vault.secret_field.protected_by_key_store')
    expect(weakDeviceCachesValue()).toBe(false)
    expect(rewrapOnNewKeyStore()).toBe(true)
  })

  it('keeps a support session away from the field', () => {
    expect(supportCanRevealField()).toBe(false)
    expect(supportSeesLabel()).toBe(true)
    expect(supportTokenFetchesFieldKey()).toBe(false)
    expect(SUPPORT_CONSENT_LINE).toBe('vault.secret_field.support_cannot_see_fields')
  })

  it('has no recovery, and re-adding a person needs the field key', () => {
    expect(fieldRecoveryExists()).toBe(false)
    expect(reAddPerson({ actorHoldsFieldKey: true })).toEqual({ ok: true, reason: 'ok' })
    expect(reAddPerson({ actorHoldsFieldKey: false })).toEqual({
      ok: false,
      reason: 'needs_field_key',
    })
    expect(OWNER_CANNOT_SEE_LINE).toBe('vault.secret_field.owner_cannot_see_the_value')
  })
})

describe('the stated limits (ENC-619)', () => {
  it('lists seven limits', () => {
    expect(secretFieldLimits()).toHaveLength(7)
    expect(SECRET_FIELD_LIMITS).toContain('cannot_be_searched')
    expect(SECRET_FIELD_LIMITS).toContain('a_security_rule_beats_a_convenient_reveal')
  })
})
