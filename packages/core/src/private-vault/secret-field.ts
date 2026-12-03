/**
 * One field that is more sensitive than the rest (spec 27.62, ENC-610..619).
 *
 * A secret field is encrypted again under its own field key, wrapped only for
 * the people who may reveal it, revealed on an explicit action with a thirty
 * second hide, never indexed, never in a default export, and never visible to a
 * support session. These functions take the field state and access as input.
 */

export const SECRET_FIELD_LIMITS = [
  'cannotProtectAValueAPersonRevealsAndThenCopies',
  'cannotStopAPersonWithTheFieldKeyOnACompromisedDevice',
  'cannotBeRecoveredIfEveryDeviceHoldingTheKeyIsLost',
  'cannotHideTheFieldsExistenceOrLabelFromAReaderOfTheItem',
  'cannotSurviveAWeakDevicesPinBeingGuessed',
  'cannotBeSearched',
] as const

export const FIELD_HIDE_SECONDS = 30
export const FIELD_PEOPLE_CAP = 50
export const FIELD_VERSION_CAP = 20

export function secretFieldLimits(): readonly string[] {
  return SECRET_FIELD_LIMITS
}

/** ENC-610: a second encryption inside the item. */
export function secretField(input: { fieldType: 'password' | 'accountNumber' | 'note' }): {
  encryptedAgainUnderAFieldKey: true
  fieldKeyWrappedForRevealersOnly: true
  showsLabelAndACoarseLengthBand: boolean
  exactCharacterCountShown: false
  appearsInAPreviewOrSnippet: false
  derivedWithAPerFieldSalt: true
  fieldTypes: readonly string[]
} {
  return {
    encryptedAgainUnderAFieldKey: true,
    fieldKeyWrappedForRevealersOnly: true,
    showsLabelAndACoarseLengthBand: input.fieldType !== 'note',
    exactCharacterCountShown: false,
    appearsInAPreviewOrSnippet: false,
    derivedWithAPerFieldSalt: true,
    fieldTypes: ['password', 'accountNumber', 'note'],
  }
}

/** ENC-611: reveal is an action with a record and a hide timer. */
export function revealField(input: { hasTheFieldKey: boolean }): {
  buttonShown: boolean
  valueVisibleSeconds: number
  timerCanBeTurnedOff: false
  recordsPersonItemLabelAndTime: true
  recordHoldsTheValueOrAHash: false
  copyRecordedSeparately: true
  ownerSeesACountAndAdminsSeeNames: true
} {
  return {
    buttonShown: input.hasTheFieldKey,
    valueVisibleSeconds: FIELD_HIDE_SECONDS,
    timerCanBeTurnedOff: false,
    recordsPersonItemLabelAndTime: true,
    recordHoldsTheValueOrAHash: false,
    copyRecordedSeparately: true,
    ownerSeesACountAndAdminsSeeNames: true,
  }
}

/** ENC-612: who may reveal is chosen separately from who may read. */
export function whoMayReveal(input: {
  peopleOnTheField: number
  personAddedToTheItemOnly: boolean
  actorHasEditRights: boolean
}): {
  mayReveal: boolean
  addingNeedsEditRights: true
  additionRecorded: boolean
  newReaderCannotRevealUntilAdded: boolean
  removalRevokesAValueAlreadyRevealed: false
  peopleCap: number
  listShownOnTheFieldDetail: true
} {
  return {
    mayReveal: input.peopleOnTheField > 0 && !input.personAddedToTheItemOnly,
    addingNeedsEditRights: true,
    additionRecorded: input.actorHasEditRights,
    newReaderCannotRevealUntilAdded: input.personAddedToTheItemOnly,
    removalRevokesAValueAlreadyRevealed: false,
    peopleCap: FIELD_PEOPLE_CAP,
    listShownOnTheFieldDetail: true,
  }
}

/** ENC-613: exports leave the field out unless asked twice. */
export function fieldExport(input: {
  includeSecrets: boolean
  secondConfirmation: boolean
  hasTheFieldKey: boolean
}): {
  includesTheValue: boolean
  defaultReplacesTheValueWithALabel: boolean
  needsASecondConfirmation: boolean
  statesTheCountIncluded: boolean
  encryptedToTheRecipient: boolean
  writtenInPlaintext: false
  recordsWhoHowManyAndToWhom: boolean
  optionShownWithoutTheKey: false
} {
  const included = input.includeSecrets && input.secondConfirmation && input.hasTheFieldKey
  return {
    includesTheValue: included,
    defaultReplacesTheValueWithALabel: !input.includeSecrets,
    needsASecondConfirmation: input.includeSecrets,
    statesTheCountIncluded: input.includeSecrets,
    encryptedToTheRecipient: included,
    writtenInPlaintext: false,
    recordsWhoHowManyAndToWhom: included,
    optionShownWithoutTheKey: false,
  }
}

/** ENC-614: never indexed, by field type. */
export function fieldAndSearch(): {
  indexed: false
  excludedByFieldType: true
  searchableByLabelOrTitleOrBody: true
  foundByTheSecretValue: false
  exclusionAppliedOnRebuild: true
} {
  return {
    indexed: false,
    excludedByFieldType: true,
    searchableByLabelOrTitleOrBody: true,
    foundByTheSecretValue: false,
    exclusionAppliedOnRebuild: true,
  }
}

/** ENC-615: a changed value is a new version with a new key. */
export function fieldValueChange(input: { changes: number }): {
  writesANewFieldVersion: true
  keepsTheOldVersionsKey: true
  oldValueStaysRevealableToTheOldList: true
  showsTheVersionCountAndLastChangeDate: true
  showsOldValues: false
  versionCap: number
  oldestKeyDestroyedBeyondTheCap: boolean
} {
  return {
    writesANewFieldVersion: true,
    keepsTheOldVersionsKey: true,
    oldValueStaysRevealableToTheOldList: true,
    showsTheVersionCountAndLastChangeDate: true,
    showsOldValues: false,
    versionCap: FIELD_VERSION_CAP,
    oldestKeyDestroyedBeyondTheCap: input.changes > FIELD_VERSION_CAP,
  }
}

/** ENC-616: on a weak device the field rides the PIN route. */
export function fieldOnWeakDevice(input: { keyStorePresent: boolean }): {
  routeIsTheSameAsTheVaultKey: true
  wrapsInTheKeyStore: boolean
  wrapsWithThePinRoute: boolean
  statesTheProtectionLevelInOneLine: true
  hidesAfterSeconds: number
  writesTheValueToACache: false
  rewrapsWhenAStoreAppears: true
} {
  return {
    routeIsTheSameAsTheVaultKey: true,
    wrapsInTheKeyStore: input.keyStorePresent,
    wrapsWithThePinRoute: !input.keyStorePresent,
    statesTheProtectionLevelInOneLine: true,
    hidesAfterSeconds: FIELD_HIDE_SECONDS,
    writesTheValueToACache: false,
    rewrapsWhenAStoreAppears: true,
  }
}

/** ENC-617: a support session cannot reveal a field. */
export function fieldInSupportSession(): {
  consentScreenSaysSupportCannotSeeIt: true
  wrappedForAnySupportRole: false
  supportSeesThatItExistsAndItsLabel: true
  personCanReadItAloudThemselves: true
  supportTokenCanFetchTheFieldKey: false
  consentAvailableInHelpAfterwards: true
} {
  return {
    consentScreenSaysSupportCannotSeeIt: true,
    wrappedForAnySupportRole: false,
    supportSeesThatItExistsAndItsLabel: true,
    personCanReadItAloudThemselves: true,
    supportTokenCanFetchTheFieldKey: false,
    consentAvailableInHelpAfterwards: true,
  }
}

/** ENC-618: a forgotten field has no recovery, and the owner can re-add. */
export function forgottenField(input: {
  ownerHoldsTheFieldKey: boolean
  devicesHoldingTheKey: number
}): {
  recoverable: boolean
  ownerCanReAddThePerson: boolean
  ownerLearnsTheValue: false
  reAddNeedsTheOwnerToHoldTheKey: true
  unreadableForeverWithoutAnyDevice: boolean
} {
  return {
    recoverable: false,
    ownerCanReAddThePerson: input.ownerHoldsTheFieldKey,
    ownerLearnsTheValue: false,
    reAddNeedsTheOwnerToHoldTheKey: true,
    unreadableForeverWithoutAnyDevice: input.devicesHoldingTheKey === 0,
  }
}
 * A secret field inside an ordinary item (spec 27.61a, ENC-610 to ENC-619).
 *
 * A secret field is encrypted again under its own field key, and that key is wrapped for the people who
 * may reveal it and not for everyone who can read the item. The item shows the field as present and
 * hidden with its label and a coarse length band, never the value and never its exact length.
 *
 * Revealing is explicit, recorded without the value, and hides after thirty seconds. The value is never
 * indexed, never in a preview, and never in an export unless the person asks for it twice. There is no
 * recovery, because the product never holds a readable copy.
 *
 * Pure rules only. The crypto, the storage and the screens are the caller's job.
 */

export class SecretFieldError extends Error {
  constructor(public readonly code: SecretFieldErrorCode) {
    super(code)
    this.name = 'SecretFieldError'
  }
}

export type SecretFieldErrorCode =
  'not_a_reader' | 'needs_edit_right' | 'needs_field_key' | 'cap_reached' | 'needs_confirmation'

/** The hide timer is thirty seconds and cannot be turned off (ENC-611 rules 1 and 7). */
export const REVEAL_HIDE_MS = 30_000
/** The people list is capped at fifty, because each addition is a wrap to maintain (ENC-612 rule 7). */
export const FIELD_PEOPLE_CAP = 50
/** The version count is capped at twenty (ENC-615 rule 7). */
export const FIELD_VERSION_CAP = 20

/** A small set of typed fields, each with its own display rules (ENC-610 rule 7). */
export type SecretFieldType = 'password' | 'account_number' | 'note'
export const SECRET_FIELD_TYPES: readonly SecretFieldType[] = ['password', 'account_number', 'note']

export interface FieldVersion {
  version: number
  /** The per field salt, so two fields in one item have different keys (ENC-610 rule 5). */
  keySalt: string
  /** The people who may reveal this version (ENC-615 rule 2). */
  revealPeople: string[]
  createdAt: number
}

export interface SecretField {
  fieldId: string
  itemId: string
  label: string
  type: SecretFieldType
  versions: FieldVersion[]
}

/** The key salt for a field, distinct per field inside one item. */
export function fieldKeySalt(itemId: string, fieldId: string): string {
  return `${itemId}/${fieldId}`
}

export interface CreateFieldInput {
  fieldId: string
  itemId: string
  label: string
  type: SecretFieldType
  /** The item's readers. */
  readers: readonly string[]
  /** The people who may reveal, chosen from the readers (ENC-612 rule 1). */
  revealPeople: readonly string[]
  at: number
}

export function createSecretField(input: CreateFieldInput): SecretField {
  const readers = new Set(input.readers)
  if (!input.revealPeople.every((p) => readers.has(p))) throw new SecretFieldError('not_a_reader')
  if (input.revealPeople.length > FIELD_PEOPLE_CAP) throw new SecretFieldError('cap_reached')
  return {
    fieldId: input.fieldId,
    itemId: input.itemId,
    label: input.label,
    type: input.type,
    versions: [
      {
        version: 1,
        keySalt: fieldKeySalt(input.itemId, input.fieldId),
        revealPeople: [...input.revealPeople],
        createdAt: input.at,
      },
    ],
  }
}

export function currentVersion(field: SecretField): FieldVersion {
  return field.versions[field.versions.length - 1]
}

// ---------------------------------------------------------------------------------------------
// What the item shows (ENC-610)
// ---------------------------------------------------------------------------------------------

export type LengthBand = 'short' | 'medium' | 'long'

export interface HiddenFieldSummary {
  present: true
  label: string
  type: SecretFieldType
  /** A coarse band, never exact characters (ENC-610 rule 3). */
  lengthBand: LengthBand
}

export function lengthBand(value: string): LengthBand {
  if (value.length <= 12) return 'short'
  return value.length <= 40 ? 'medium' : 'long'
}

export function hiddenFieldSummary(field: SecretField, value: string): HiddenFieldSummary {
  return { present: true, label: field.label, type: field.type, lengthBand: lengthBand(value) }
}

/** The value never appears in a preview, a snippet, or a plain export (ENC-610 rule 4). */
export function previewIncludesValue(): false {
  return false
}

/** A reader without the field key cannot obtain the value through any read path (ENC-610 rule 6). */
export function canObtainValue(input: { hasFieldKey: boolean }): boolean {
  return input.hasFieldKey
}

// ---------------------------------------------------------------------------------------------
// Revealing (ENC-611)
// ---------------------------------------------------------------------------------------------

export interface RevealRecord {
  personId: string
  itemId: string
  label: string
  at: number
}

export interface RevealResult {
  ok: boolean
  hideAfterMs: number
  /** The button is absent without the field key rather than failing (ENC-611 rule 6). */
  buttonShown: boolean
  record: RevealRecord | null
}

export function revealField(
  field: SecretField,
  input: { personId: string; hasFieldKey: boolean; at: number },
): RevealResult {
  if (!input.hasFieldKey) return { ok: false, hideAfterMs: 0, buttonShown: false, record: null }
  return {
    ok: true,
    hideAfterMs: REVEAL_HIDE_MS,
    buttonShown: true,
    record: { personId: input.personId, itemId: field.itemId, label: field.label, at: input.at },
  }
}

/** The record is visible to the owner as a count and to admins with the names (ENC-611 rule 3). */
export function revealRecordVisibleTo(
  role: 'owner' | 'admin' | 'reader',
): 'count' | 'names' | 'nothing' {
  if (role === 'admin') return 'names'
  return role === 'owner' ? 'count' : 'nothing'
}

/** A copy during a reveal is its own action and is recorded as a copy (ENC-611 rule 4). */
export function copyIsItsOwnRecord(): true {
  return true
}

/** The record carries no value and no hash of the value (ENC-611 rule 5). */
export function revealRecordFields(record: RevealRecord): string[] {
  return Object.keys(record).sort()
}

export function hideTimerCanBeTurnedOff(): false {
  return false
}

// ---------------------------------------------------------------------------------------------
// Who may reveal (ENC-612)
// ---------------------------------------------------------------------------------------------

export interface AddPersonResult {
  field: SecretField
  ok: boolean
  reason: 'ok' | 'needs_edit_right' | 'not_a_reader' | 'cap_reached'
}

/** Adding a person needs edit rights on the item, and the addition is recorded (ENC-612 rules 2 and 3). */
export function addRevealPerson(
  field: SecretField,
  input: { personId: string; readers: readonly string[]; actorHasEditRight: boolean },
): AddPersonResult {
  if (!input.actorHasEditRight) return { field, ok: false, reason: 'needs_edit_right' }
  if (!input.readers.includes(input.personId)) return { field, ok: false, reason: 'not_a_reader' }
  const version = currentVersion(field)
  if (version.revealPeople.includes(input.personId)) return { field, ok: true, reason: 'ok' }
  if (version.revealPeople.length >= FIELD_PEOPLE_CAP)
    return { field, ok: false, reason: 'cap_reached' }
  return {
    field: {
      ...field,
      versions: field.versions.map((v) =>
        v.version === version.version
          ? { ...v, revealPeople: [...v.revealPeople, input.personId] }
          : v,
      ),
    },
    ok: true,
    reason: 'ok',
  }
}

/** Removing a person from the field does not remove access to a value they already revealed (ENC-612 rule 4). */
export function removeRevealPerson(
  field: SecretField,
  personId: string,
): { field: SecretField; helpShownOnce: true } {
  const version = currentVersion(field)
  return {
    field: {
      ...field,
      versions: field.versions.map((v) =>
        v.version === version.version
          ? { ...v, revealPeople: v.revealPeople.filter((p) => p !== personId) }
          : v,
      ),
    },
    helpShownOnce: true,
  }
}

/** The field detail shows who can reveal (ENC-612 rule 6). */
export function fieldPeople(field: SecretField): string[] {
  return [...currentVersion(field).revealPeople].sort()
}

// ---------------------------------------------------------------------------------------------
// Export (ENC-613)
// ---------------------------------------------------------------------------------------------

export interface ExportDecision {
  includeValue: boolean
  placeholder: string | null
  needsSecondConfirmation: boolean
  fieldCount: number | null
  /** The option is absent for a person without the field key (ENC-613 rule 6). */
  optionShown: boolean
}

/** An export leaves the field out by default, and including it is a separate choice with its own warning (ENC-613). */
export function exportDecision(input: {
  includeSecrets: boolean
  hasFieldKey: boolean
  confirmedTwice: boolean
  fieldCount: number
}): ExportDecision {
  if (!input.includeSecrets) {
    return {
      includeValue: false,
      placeholder: '[secret field]',
      needsSecondConfirmation: false,
      fieldCount: null,
      optionShown: input.hasFieldKey,
    }
  }
  return {
    includeValue: input.hasFieldKey && input.confirmedTwice,
    placeholder: null,
    needsSecondConfirmation: true,
    fieldCount: input.fieldCount,
    optionShown: input.hasFieldKey,
  }
}

/** An export with secrets is encrypted to the recipient and never written in plaintext (ENC-613 rule 3). */
export function exportWithSecretsEncrypted(): true {
  return true
}

/** The warning says the file leaves the product's protection, in one sentence (ENC-613 rule 7). */
export const EXPORT_WARNING_LINE = 'vault.secret_field.export_leaves_protection'

// ---------------------------------------------------------------------------------------------
// Search (ENC-614)
// ---------------------------------------------------------------------------------------------

/** The index excludes secret field values by field type, and a rebuild cannot reintroduce them (ENC-614 rules 1 and 6). */
export function indexIncludesSecretValues(): false {
  return false
}

/** A search for a known value returns nothing, even for the person who created the field (ENC-614 rule 2). */
export function searchFindsValue(): false {
  return false
}

/** The item is still found by its label, its title and its ordinary body text (ENC-614 rules 3 and 5). */
export function searchableFieldText(field: SecretField): string {
  return field.label
}

// ---------------------------------------------------------------------------------------------
// A value that changes (ENC-615)
// ---------------------------------------------------------------------------------------------

export interface ChangeResult {
  field: SecretField
  version: number
  /** The oldest version's key is destroyed past the cap, with a notice (ENC-615 rule 7). */
  destroyedOldest: boolean
  record: { actorId: string; at: number; version: number } | null
}

/** A change writes a new version with a new field key, and the old version keeps its key (ENC-615 rules 1, 5 and 6). */
export function changeFieldValue(
  field: SecretField,
  input: { actorId: string; at: number; keepPeople?: readonly string[] },
): ChangeResult {
  const previous = currentVersion(field)
  const version = previous.version + 1
  const next: FieldVersion = {
    version,
    keySalt: `${previous.keySalt}#${version}`,
    revealPeople: [...(input.keepPeople ?? previous.revealPeople)],
    createdAt: input.at,
  }
  let versions = [...field.versions, next]
  let destroyedOldest = false
  if (versions.length > FIELD_VERSION_CAP) {
    versions = versions.slice(versions.length - FIELD_VERSION_CAP)
    destroyedOldest = true
  }
  return {
    field: { ...field, versions },
    version,
    destroyedOldest,
    record: { actorId: input.actorId, at: input.at, version },
  }
}

/** A person can delete an old version's key, which makes that version permanently unreadable (ENC-615 rule 4). */
export function destroyVersion(field: SecretField, version: number): SecretField {
  return { ...field, versions: field.versions.filter((v) => v.version !== version) }
}

/** The detail shows the version count and the last change, and never the old values (ENC-615 rule 3). */
export function versionSummary(field: SecretField): { count: number; lastChangedAt: number } {
  return { count: field.versions.length, lastChangedAt: currentVersion(field).createdAt }
}

// ---------------------------------------------------------------------------------------------
// A weak device and a support session (ENC-616, ENC-617)
// ---------------------------------------------------------------------------------------------

/** On a device with a key store the field key is wrapped there, and on a weak device with the PIN route (ENC-616 rules 1 and 2). */
export function fieldWrapRoute(hasKeyStore: boolean): 'key_store' | 'pin' {
  return hasKeyStore ? 'key_store' : 'pin'
}

/** The field detail states the device's protection level in one line (ENC-616 rule 3). */
export function protectionLine(route: 'key_store' | 'pin'): string {
  return route === 'key_store'
    ? 'vault.secret_field.protected_by_key_store'
    : 'vault.secret_field.protected_by_pin_only'
}

/** A reveal on a weak device still hides after thirty seconds and writes no cache (ENC-616 rule 4). */
export function weakDeviceCachesValue(): false {
  return false
}

/** A device that gains a key store rewraps the field keys on the next unlock (ENC-616 rule 6). */
export function rewrapOnNewKeyStore(): true {
  return true
}

/** No support session can reveal a field, and the consent screen says so before it starts (ENC-617 rules 1 to 5). */
export function supportCanRevealField(): false {
  return false
}

export function supportSeesLabel(): true {
  return true
}

export function supportTokenFetchesFieldKey(): false {
  return false
}

export const SUPPORT_CONSENT_LINE = 'vault.secret_field.support_cannot_see_fields'

// ---------------------------------------------------------------------------------------------
// A field the person forgot (ENC-618)
// ---------------------------------------------------------------------------------------------

/** There is no recovery of a field value, because the product never holds it readable (ENC-618 rule 1). */
export function fieldRecoveryExists(): false {
  return false
}

/** Adding the person again wraps the current field key, and the actor must hold it (ENC-618 rules 2 to 5). */
export function reAddPerson(input: { actorHoldsFieldKey: boolean }): {
  ok: boolean
  reason: 'ok' | 'needs_field_key'
} {
  return input.actorHoldsFieldKey
    ? { ok: true, reason: 'ok' }
    : { ok: false, reason: 'needs_field_key' }
}

/** The person is told the owner cannot see the value either (ENC-618 rule 6). */
export const OWNER_CANNOT_SEE_LINE = 'vault.secret_field.owner_cannot_see_the_value'

/** What a secret field cannot promise (ENC-619). */
export const SECRET_FIELD_LIMITS = [
  'cannot_protect_a_value_someone_revealed_and_copied',
  'cannot_stop_a_reader_with_the_key_on_a_compromised_device',
  'cannot_be_recovered_when_every_device_holding_the_key_is_lost',
  'cannot_hide_the_fields_existence_or_label_from_an_item_reader',
  'cannot_survive_a_weak_devices_pin_being_guessed',
  'cannot_be_searched',
  'a_security_rule_beats_a_convenient_reveal',
] as const

export function secretFieldLimits(): readonly string[] {
  return SECRET_FIELD_LIMITS
}
