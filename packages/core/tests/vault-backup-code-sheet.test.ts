import { describe, expect, it } from 'vitest'

import {
  BACKUP_CODE_CONFLICT_RULE,
  BACKUP_CODE_LIMITS,
  CODE_GROUP_SIZE,
  CODE_SHEET,
  canGenerateCode,
  canRotateWithoutKey,
  codeIsTheKey,
  deviceListShowsLastSeen,
  failedEntryLine,
  lostDeviceLine,
  makeCode,
  newCountryNotice,
  noPathState,
  noticeSettings,
  parseCode,
  printCountRecorded,
  productStoresCode,
  regenerateCode,
  refusesOwnKey,
  region,
  regenerationLine,
  removingDeviceStopsSync,
  rotationInvalidatesCodes,
  rotationNeedsCurrentKey,
  rotationReachesTakenCopy,
  setupPath,
  sharedCodeRemedy,
  signInOffersCodePath,
  supportHoldsKey,
  unlockWithCode,
  usesFuzzyMatch,
  wipeLocalCopyExists,
} from '../src/private-vault/backup-code'

const at = 1_700_000_000_000
const key = 'abcdefghijklmnopqrstuvwx'

describe('backup code: the code is the key', () => {
  it('groups the key the way the sheet does and adds a checksum', () => {
    expect(CODE_GROUP_SIZE).toBe(4)
    const code = makeCode(key)
    expect(code.grouped).toBe('abcd-efgh-ijkl-mnop-qrst-uvwx')
    expect(code.checksum).toHaveLength(2)
    expect(codeIsTheKey()).toBe(true)
    expect(productStoresCode()).toBe(false)
  })

  it('checks the checksum locally before any request', () => {
    const code = makeCode(key)
    const ok = parseCode(code.grouped, code.checksum)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.groups).toHaveLength(6)
    expect(parseCode('', code.checksum)).toEqual({ ok: false, reason: 'empty', failingGroup: null })
    expect(parseCode('abcd-efgh!', code.checksum)).toMatchObject({ ok: false, reason: 'charset' })
    const bad = parseCode('abcd-efgh-ijkl-mnop-qrst-uvwz', code.checksum)
    expect(bad).toMatchObject({ ok: false, reason: 'checksum' })
    if (bad.ok) return
    expect(bad.failingGroup).toBe(6)
    expect(failedEntryLine(6).params.group).toBe(6)
  })

  it('makes a code only while the vault is unlocked', () => {
    expect(canGenerateCode(true)).toBe(true)
    expect(canGenerateCode(false)).toBe(false)
  })
})

describe('backup code: the print sheet', () => {
  it('matches the key sheet and carries no address', () => {
    expect(CODE_SHEET.sameGroupingAsKeySheet).toBe(true)
    expect(CODE_SHEET.namesVaultAndDate).toBe(true)
    expect(CODE_SHEET.includesAddress).toBe(false)
    expect(CODE_SHEET.saysItIsTheKey).toBe(true)
    expect(CODE_SHEET.offersFileSave).toBe(false)
    expect(printCountRecorded()).toBe(true)
  })
})

describe('backup code: a new device', () => {
  it('offers the code path, unlocks locally or syncs, and records the path', () => {
    expect(signInOffersCodePath()).toBe(true)
    expect(setupPath()).toBe('code')
    expect(unlockWithCode(true)).toEqual({ unlocksLocal: true, syncs: false })
    expect(unlockWithCode(false)).toEqual({ unlocksLocal: false, syncs: true })
  })
})

describe('backup code: regeneration', () => {
  it('formats the same key and says old codes still work', () => {
    const regenerated = regenerateCode(key, at)
    expect(regenerated.grouped).toBe(makeCode(key).grouped)
    expect(regenerated.oldCodeStillWorks).toBe(true)
    expect(regenerated.recorded).toEqual({ at, value: null })
    expect(regenerationLine()).toEqual({ key: 'vault.code.oldCodesStillWork' })
  })
})

describe('backup code: a shared code', () => {
  it('names rotation as the remedy and admits what it cannot reach', () => {
    expect(sharedCodeRemedy()).toEqual({
      key: 'vault.code.sharedCodeNeedsRotation',
      linksTo: 'rotation',
    })
    expect(rotationInvalidatesCodes()).toBe(true)
    expect(rotationNeedsCurrentKey()).toBe(true)
    expect(rotationReachesTakenCopy()).toBe(false)
    expect(canRotateWithoutKey()).toBe(false)
  })
})

describe('backup code: a lost device', () => {
  it('offers no wipe and points at rotation', () => {
    expect(lostDeviceLine()).toEqual({ key: 'vault.code.codeOnPhone' })
    expect(wipeLocalCopyExists()).toBe(false)
    expect(removingDeviceStopsSync()).toBe(true)
    expect(deviceListShowsLastSeen()).toBe(true)
  })
})

describe('backup code: another country', () => {
  it('sends one line for a new country and none for a repeat', () => {
    expect(region('eg')).toEqual({ country: 'EG', coarse: true, fromAddress: false })
    const first = newCountryNotice({ country: 'de', seenCountries: ['EG'], at, enabled: true })
    expect(first.line?.params.country).toBe('DE')
    expect(first.blocksUnlock).toBe(false)
    expect(
      newCountryNotice({ country: 'EG', seenCountries: ['eg'], at, enabled: true }).line,
    ).toBeNull()
    expect(
      newCountryNotice({ country: 'de', seenCountries: [], at, enabled: false }).line,
    ).toBeNull()
    expect(noticeSettings()).toEqual({ defaultOn: true, canTurnOff: true })
  })
})

describe('backup code: stored in the vault', () => {
  it('refuses the vault own key or code exactly', () => {
    const code = makeCode(key)
    expect(refusesOwnKey({ value: key, currentKey: key, currentCode: code.grouped }).refused).toBe(
      true,
    )
    expect(
      refusesOwnKey({ value: code.grouped, currentKey: key, currentCode: code.grouped }).refused,
    ).toBe(true)
    expect(
      refusesOwnKey({ value: 'a note', currentKey: key, currentCode: code.grouped }).refused,
    ).toBe(false)
    expect(
      refusesOwnKey({ value: `${key}x`, currentKey: key, currentCode: code.grouped }).refused,
    ).toBe(false)
    expect(usesFuzzyMatch()).toBe(false)
  })
})

describe('backup code: no path', () => {
  it('says so plainly with no form and no error styling', () => {
    const state = noPathState()
    expect(state.offersForm).toBe(false)
    expect(state.namesPrintedSheet).toBe(true)
    expect(state.namesCode).toBe(true)
    expect(state.errorStyling).toBe(false)
    expect(state.offersItemList).toBe(true)
    expect(supportHoldsKey()).toBe(false)
  })
})

describe('backup code: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(BACKUP_CODE_LIMITS).toHaveLength(7)
    expect(new Set(BACKUP_CODE_LIMITS).size).toBe(7)
    expect(BACKUP_CODE_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
