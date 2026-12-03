import { describe, expect, it } from 'vitest'

import {
  BACKGROUND_LOCK_MS,
  CLIPBOARD_CLEAR_FROM_COPY_REPORT,
  KEYBOARD_HELP,
  KEYBOARD_HELP_KEYS,
  LONG_SECRET_SCROLLS,
  MIN_SCREEN_WIDTH,
  MOBILE_CONFLICT_RULE,
  MOBILE_LIMITS,
  PLATFORM_PASSWORD_MANAGER,
  PRINT_GROUP_SIZE,
  REVEAL_HOLD_MS,
  REVEAL_MAX_MS,
  TASK_SWITCHER_COVER_BEST_EFFORT,
  captureBlock,
  declineManagerPromptLine,
  detectsScreenshot,
  isSecretField,
  managerSaveAction,
  onBackground,
  onForeground,
  pasteIntoField,
  pressAndHold,
  revealActive,
  revealOnSharedDevice,
  revealPathOffered,
  revealPersisted,
  searchFieldAttributes,
  secretFieldAttributes,
  typeSize,
  wrapGroups,
} from '../src/private-vault/mobile-input'

const at = 1_700_000_000_000

describe('mobile: the secret field', () => {
  it('carries the password marking and turns off the three helpers', () => {
    const field = secretFieldAttributes()
    expect(field).toEqual({
      platformPasswordMarking: true,
      autoCapitalize: 'none',
      autoCorrect: false,
      spellCheck: false,
      suppressSuggestionStrip: true,
    })
    expect(isSecretField(field)).toBe(true)
    expect(isSecretField({ platformPasswordMarking: true })).toBe(false)
  })

  it('leaves a search field suggesting', () => {
    const search = searchFieldAttributes()
    expect(search.suggests).toBe(true)
    expect(isSecretField(search)).toBe(false)
  })
})

describe('mobile: the keyboard', () => {
  it('names the dictionary and the cloud sync, and clears neither', () => {
    expect(KEYBOARD_HELP.namesDictionary).toBe(true)
    expect(KEYBOARD_HELP.namesCloudSync).toBe(true)
    expect(KEYBOARD_HELP.namesVendor).toBe(false)
    expect(KEYBOARD_HELP.clearsDictionary).toBe(false)
    expect(KEYBOARD_HELP.detectsKeyboard).toBe(false)
    expect(KEYBOARD_HELP.mitigation).toBe('reveal_path')
    expect(KEYBOARD_HELP_KEYS).toHaveLength(4)
    expect(KEYBOARD_HELP_KEYS.some((key) => key.endsWith('keyboardDictionary'))).toBe(true)
    expect(KEYBOARD_HELP_KEYS.some((key) => key.endsWith('cloudSyncedKeyboard'))).toBe(true)
    expect(revealPathOffered()).toBe(true)
  })
})

describe('mobile: a paste', () => {
  it('applies the field rules and creates no copy event', () => {
    const short = pasteIntoField('abc', (value) => ({ ok: value.length >= 8 }))
    expect(short.ok).toBe(true)
    expect(short.createsCopyEvent).toBe(false)
    expect(short.fieldCheck).toEqual({ ok: false })
    const long = pasteIntoField('a-long-secret', (value) => ({ ok: value.length >= 8 }))
    expect(long.fieldCheck).toEqual({ ok: true })
    expect(long.clipboardHistoryPossible).toBe(true)
    expect(CLIPBOARD_CLEAR_FROM_COPY_REPORT).toBe(true)
  })
})

describe('mobile: the screen', () => {
  it('sets the capture flag only while a secret is revealed', () => {
    expect(captureBlock(true, true)).toEqual({ flagSet: true, helpLine: null })
    expect(captureBlock(true, false)).toEqual({ flagSet: false, helpLine: null })
    expect(captureBlock(false, true)).toEqual({
      flagSet: false,
      helpLine: { key: 'vault.mobile.screenshotPossible' },
    })
    expect(detectsScreenshot()).toBe(false)
  })

  it('never hands a secret to the platform password manager', () => {
    expect(PLATFORM_PASSWORD_MANAGER.handsSecretToManager).toBe(false)
    expect(PLATFORM_PASSWORD_MANAGER.offersSave).toBe(false)
    expect(PLATFORM_PASSWORD_MANAGER.autofillInsideVaultOnly).toBe(true)
    expect(managerSaveAction()).toBeNull()
    expect(declineManagerPromptLine()).toEqual({ key: 'vault.mobile.declineManagerPrompt' })
  })
})

describe('mobile: the reveal while typing', () => {
  it('needs a press and hold', () => {
    expect(REVEAL_HOLD_MS).toBe(600)
    expect(pressAndHold(200)).toBe(false)
    expect(pressAndHold(600)).toBe(true)
  })

  it('ends on focus loss or the stated time', () => {
    expect(REVEAL_MAX_MS).toBe(30_000)
    expect(revealActive({ focused: true, elapsedMs: 1000 })).toBe(true)
    expect(revealActive({ focused: false, elapsedMs: 1000 })).toBe(false)
    expect(revealActive({ focused: true, elapsedMs: REVEAL_MAX_MS })).toBe(false)
    expect(revealPersisted()).toBe(false)
    expect(revealOnSharedDevice()).toBe(true)
  })
})

describe('mobile: a backgrounded app', () => {
  it('masks the reveals and shows a plain cover', () => {
    const background = onBackground(at)
    expect(background.maskedAll).toBe(true)
    expect(background.cover).toEqual({ plain: true, noItemName: true })
    expect(background.locksAt).toBe(at + BACKGROUND_LOCK_MS)
    expect(BACKGROUND_LOCK_MS).toBe(300_000)
  })

  it('shows the cover on return and locks after five minutes', () => {
    expect(onForeground(at, at + 60_000)).toEqual({ showCover: true, locked: false })
    expect(onForeground(at, at + BACKGROUND_LOCK_MS)).toEqual({ showCover: true, locked: true })
    expect(TASK_SWITCHER_COVER_BEST_EFFORT).toBe(true)
  })
})

describe('mobile: a small screen', () => {
  it('wraps in whole groups and changes no character', () => {
    expect(PRINT_GROUP_SIZE).toBe(4)
    const secret = 'abcdefghijkl'
    const lines = wrapGroups(secret, 9)
    expect(lines).toEqual(['abcd efgh', 'ijkl'])
    expect(lines.join('').replace(/ /g, '')).toBe(secret)
    for (const line of lines) {
      expect(line.split(' ').every((group) => group.length <= PRINT_GROUP_SIZE)).toBe(true)
    }
    expect(wrapGroups(secret, 2)).toEqual([secret])
  })

  it('keeps the type large and scrolls a long secret', () => {
    expect(MIN_SCREEN_WIDTH).toBe(320)
    expect(typeSize(320)).toBe(20)
    expect(typeSize(300)).toBe(18)
    expect(LONG_SECRET_SCROLLS).toBe(true)
  })
})

describe('mobile: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(MOBILE_LIMITS).toHaveLength(7)
    expect(new Set(MOBILE_LIMITS).size).toBe(7)
    expect(MOBILE_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
