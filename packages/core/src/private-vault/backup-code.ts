/**
 * A backup code kept beside the key (spec 27.102, ENC-1010 to ENC-1019). Pure rules, no I/O.
 *
 * 1. A backup code is the vault key in a compact form, in the same grouping as a printed sheet,
 *    with a checksum. It is generated only while the vault is unlocked, it is never stored by the
 *    product, and the screen says it is the key.
 * 2. The code screen offers a print sheet with the key sheet's grouping and warnings. The sheet
 *    names the vault and the date and no address, says the code is the key, and offers no file.
 * 3. A new device accepts the code on the sign in screen beside the recovery path, checks the
 *    checksum before any network call, and records the code path as its setup path.
 * 4. A code shared by mistake is a shared key: the remedy is a rotation, which makes every old
 *    code useless and needs the current key. A rotation cannot reach a copy already taken.
 * 5. A code on a lost device is a lost key. There is no remote wipe of a local copy, and the
 *    remedy is a rotation.
 * 6. A successful unlock from a new country sends one line naming the country and the time, on by
 *    default, and it never blocks the unlock.
 * 7. The field check refuses the vault's own key or code as an item value, exactly and not
 *    fuzzily, and offers the print sheet instead. A rotated key's old value is no longer refused.
 * 8. Regenerating a code formats the same key: the old code still opens the vault, and the screen
 *    says so.
 * 9. A person with no key and no code has no path from the product, and the screen says so without
 *    a form and without error styling.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

/** The same grouping the printed sheet uses (ENC-671). */
export const CODE_GROUP_SIZE = 4

/** A code is the key with a checksum, so it is never shorter than the key it carries. */
export function makeCode(key: string): { grouped: string; checksum: string } {
  const groups: string[] = []
  for (let index = 0; index < key.length; index += CODE_GROUP_SIZE) {
    groups.push(key.slice(index, index + CODE_GROUP_SIZE))
  }
  let sum = 0
  for (const char of key) sum = (sum + char.charCodeAt(0)) % 97
  return { grouped: groups.join('-'), checksum: sum.toString().padStart(2, '0') }
}

export type CodeCheck =
  | { ok: true; groups: string[] }
  | { ok: false; reason: 'checksum' | 'charset' | 'empty'; failingGroup: number | null }

function checksumOf(value: string): string {
  let sum = 0
  for (const char of value) sum = (sum + char.charCodeAt(0)) % 97
  return sum.toString().padStart(2, '0')
}

function group(value: string): string[] {
  return value.match(new RegExp(`.{1,${CODE_GROUP_SIZE}}`, 'g')) ?? []
}

/** The checksum is checked before any network call, so a typo is refused locally. */
export function parseCode(input: string, expectedChecksum: string): CodeCheck {
  const cleaned = input.trim().replace(/-/g, '')
  if (!cleaned) return { ok: false, reason: 'empty', failingGroup: null }
  if (!/^[a-z0-9]+$/i.test(cleaned)) {
    const badIndex = cleaned.search(/[^a-z0-9]/i)
    return {
      ok: false,
      reason: 'charset',
      failingGroup: Math.floor(badIndex / CODE_GROUP_SIZE) + 1,
    }
  }
  if (checksumOf(cleaned) !== expectedChecksum) {
    return { ok: false, reason: 'checksum', failingGroup: group(cleaned).length }
  }
  return { ok: true, groups: group(cleaned) }
}

/** The code is the key, and the screen says so in one line. */
export function codeIsTheKey(): true {
  return true
}

/** A code can be made only while the vault is unlocked, since the key is needed to make it. */
export function canGenerateCode(unlocked: boolean): boolean {
  return unlocked
}

/** The product never stores the code. */
export function productStoresCode(): false {
  return false
}

/** Regenerating formats the same key, so an old code still opens the vault. */
export function regenerateCode(
  key: string,
  at: number,
): {
  grouped: string
  checksum: string
  oldCodeStillWorks: true
  recorded: { at: number; value: null }
} {
  const code = makeCode(key)
  return {
    grouped: code.grouped,
    checksum: code.checksum,
    oldCodeStillWorks: true,
    recorded: { at, value: null },
  }
}

/** The screen says old codes still open the vault, since the key did not change. */
export function regenerationLine(): { key: string } {
  return { key: 'vault.code.oldCodesStillWork' }
}

/** The print sheet is the key sheet with the code's own label. */
export const CODE_SHEET = {
  sameGroupingAsKeySheet: true,
  namesVaultAndDate: true,
  includesAddress: false,
  saysItIsTheKey: true,
  offersFileSave: false,
} as const

/** The print count is recorded on the key's own details. */
export function printCountRecorded(): true {
  return true
}

/** The sign in screen offers the code path beside the recovery path. */
export function signInOffersCodePath(): true {
  return true
}

/** A valid code unlocks the local copy if one exists and syncs if not. */
export function unlockWithCode(hasLocalCopy: boolean): { unlocksLocal: boolean; syncs: boolean } {
  return { unlocksLocal: hasLocalCopy, syncs: !hasLocalCopy }
}

/** The device records the code path as its setup path. */
export function setupPath(): 'code' {
  return 'code'
}

/** A failed entry names the failing group by position. */
export function failedEntryLine(group: number): { key: string; params: Record<string, number> } {
  return { key: 'vault.code.groupFailed', params: { group } }
}

/** The code screen names rotation as the remedy for a shared code, and links to it. */
export function sharedCodeRemedy(): { key: string; linksTo: 'rotation' } {
  return { key: 'vault.code.sharedCodeNeedsRotation', linksTo: 'rotation' }
}

/** A rotation makes every old code and sheet useless. */
export function rotationInvalidatesCodes(): true {
  return true
}

/** A rotation needs the current key, so a person who shared the code still has a path if they
 * hold the key elsewhere. */
export function rotationNeedsCurrentKey(): true {
  return true
}

/** The help says a rotation does not reach a copy someone already took. */
export function rotationReachesTakenCopy(): false {
  return false
}

/** A person with no other copy cannot rotate, since a rotation is a re-encryption. */
export function canRotateWithoutKey(): false {
  return false
}

/** The code screen says a code kept on a phone carries that phone's risks. */
export function lostDeviceLine(): { key: string } {
  return { key: 'vault.code.codeOnPhone' }
}

/** There is no remote wipe of a device's local copy. */
export function wipeLocalCopyExists(): false {
  return false
}

/** Removing the device from the account stops its sync. */
export function removingDeviceStopsSync(): true {
  return true
}

/** The device list shows the last seen time, so a person can judge the risk. */
export function deviceListShowsLastSeen(): true {
  return true
}

export interface Region {
  country: string
  /** A region is coarse and derived from the network, never from an address. */
  coarse: true
  fromAddress: false
}

export function region(country: string): Region {
  return { country: country.trim().toUpperCase(), coarse: true, fromAddress: false }
}

export interface NewCountryNotice {
  line: { key: string; params: Record<string, string> } | null
  blocksUnlock: false
}

/** The first unlock from a new country sends one line; a repeat sends none. */
export function newCountryNotice(input: {
  country: string
  seenCountries: readonly string[]
  at: number
  enabled: boolean
}): NewCountryNotice {
  const seen = input.seenCountries.map((value) => value.toUpperCase())
  if (!input.enabled || seen.includes(input.country.toUpperCase())) {
    return { line: null, blocksUnlock: false }
  }
  return {
    line: { key: 'vault.code.newCountry', params: { country: region(input.country).country } },
    blocksUnlock: false,
  }
}

/** The line is on by default and a person can turn it off. */
export function noticeSettings(): { defaultOn: true; canTurnOff: true } {
  return { defaultOn: true, canTurnOff: true }
}

export interface OwnKeyRefusal {
  refused: boolean
  line: { key: string } | null
  offersPrintSheet: true
}

/**
 * The field check refuses the vault's own key or code as an item value, exactly and not fuzzily.
 * A rotated key's old value is no longer the key, so it is no longer refused.
 */
export function refusesOwnKey(input: {
  value: string
  currentKey: string
  currentCode: string
}): OwnKeyRefusal {
  const normalise = (value: string) => value.trim().replace(/-/g, '').toLowerCase()
  const refused =
    normalise(input.value) === normalise(input.currentKey) ||
    normalise(input.value) === normalise(input.currentCode)
  if (!refused) return { refused: false, line: null, offersPrintSheet: true }
  return { refused: true, line: { key: 'vault.code.cannotStoreOwnKey' }, offersPrintSheet: true }
}

/** The check is exact, since a fuzzy match on a key is noise. */
export function usesFuzzyMatch(): false {
  return false
}

export interface NoPathState {
  offersForm: false
  namesPrintedSheet: true
  namesCode: true
  errorStyling: false
  offersItemList: true
  line: { key: string }
}

/** With no key and no code the screen says so plainly and offers no form. */
export function noPathState(): NoPathState {
  return {
    offersForm: false,
    namesPrintedSheet: true,
    namesCode: true,
    errorStyling: false,
    offersItemList: true,
    line: { key: 'vault.code.noPath' },
  }
}

/** Support holds no key and cannot help. */
export function supportHoldsKey(): false {
  return false
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const BACKUP_CODE_LIMITS = [
  'vault.code.limit.needsVault',
  'vault.code.limit.needsRotation',
  'vault.code.limit.notShorter',
  'vault.code.limit.cannotReachCopy',
  'vault.code.limit.notInsideVault',
  'vault.code.limit.noSupportUnlock',
  'vault.code.limit.securityWins',
] as const

/** A conflict between a convenient recovery and a security rule resolves for the rule. */
export const BACKUP_CODE_CONFLICT_RULE = {
  resolvesFor: 'security',
  recordedAs: 'decision',
} as const
