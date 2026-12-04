import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_LOCK_MINUTES,
  PHONE_KEYBOARD_LIMITS,
  REVEAL_SECONDS,
  backgrounded,
  captureBlock,
  cloudSyncedKeyboard,
  keyboardDictionary,
  narrowScreen,
  pasteIntoAPhoneField,
  phoneKeyboardLimits,
  platformPasswordManager,
  revealWhileTyping,
  secretField,
} from '../src/private-vault/phone-keyboard'

describe('phone keyboard limits', () => {
  it('states the six things a phone keyboard cannot promise', () => {
    expect(phoneKeyboardLimits()).toEqual(PHONE_KEYBOARD_LIMITS)
    expect(PHONE_KEYBOARD_LIMITS.length).toBe(6)
    expect(BACKGROUND_LOCK_MINUTES).toBe(5)
  })
})

describe('secretField', () => {
  it('turns off suggestions and never detects the keyboard', () => {
    const field = secretField()
    expect(field.markedAsAPassword).toBe(true)
    expect(field.autocorrectOff).toBe(true)
    expect(field.autocapitalizationOff).toBe(true)
    expect(field.spellCheckOff).toBe(true)
    expect(field.suppressesTheSuggestionStrip).toBe(true)
    expect(field.aSearchFieldSuggests).toBe(true)
    expect(field.detectsTheKeyboard).toBe(false)
  })
})

describe('keyboardDictionary', () => {
  it('cannot clear a dictionary and offers the reveal path', () => {
    const dictionary = keyboardDictionary()
    expect(dictionary.clearsTheDictionary).toBe(false)
    expect(dictionary.namesTheDictionaryInTheHelp).toBe(true)
    expect(dictionary.offersTheRevealPath).toBe(true)
    expect(dictionary.suggestsAKeyboardWithoutCloudSync).toBe(true)
  })
})

describe('pasteIntoAPhoneField', () => {
  it('allows the paste and applies the field rules', () => {
    const paste = pasteIntoAPhoneField()
    expect(paste.allowed).toBe(true)
    expect(paste.createsACopyEvent).toBe(false)
    expect(paste.appliesTheFieldRules).toBe(true)
    expect(paste.theClipboardHistoryMayKeepIt).toBe(true)
    expect(paste.canClearTheClipboardWhereAllowed).toBe(true)
  })
})

describe('captureBlock', () => {
  it('sets the flag only while a secret is revealed', () => {
    expect(captureBlock({ platformSupportsIt: true, secretRevealed: true }).flagSet).toBe(true)
    expect(captureBlock({ platformSupportsIt: true, secretRevealed: false }).flagSet).toBe(false)
    expect(captureBlock({ platformSupportsIt: false, secretRevealed: true }).flagSet).toBe(false)
    const unsupported = captureBlock({ platformSupportsIt: false, secretRevealed: true })
    expect(unsupported.detectsAScreenshot).toBe(false)
    expect(unsupported.helpSaysAScreenshotCanCapture).toBe(true)
  })
})

describe('platformPasswordManager', () => {
  it('hands nothing to the platform manager', () => {
    const manager = platformPasswordManager()
    expect(manager.handsASecretToTheManager).toBe(false)
    expect(manager.marksTheFieldAgainstASavePrompt).toBe(true)
    expect(manager.theManagerMayStillPrompt).toBe(true)
    expect(manager.suggestsDeclining).toBe(true)
  })
})

describe('cloudSyncedKeyboard', () => {
  it('names the risk without naming a vendor', () => {
    const keyboard = cloudSyncedKeyboard()
    expect(keyboard.namesTheRisk).toBe(true)
    expect(keyboard.namesAVendor).toBe(false)
    expect(keyboard.answerIsTheRevealAndCopyPath).toBe(true)
    expect(keyboard.blocksTheKeyboard).toBe(false)
  })
})

describe('revealWhileTyping', () => {
  it('ends on focus loss and stores no reveal state', () => {
    const revealed = revealWhileTyping({ focusLost: true })
    expect(revealed.needsAPressAndHold).toBe(true)
    expect(revealed.endsOnFocusLoss).toBe(true)
    expect(revealed.endsAfterSeconds).toBe(REVEAL_SECONDS)
    expect(revealed.changesTheValue).toBe(false)
    expect(revealed.storesTheRevealState).toBe(false)
    expect(revealWhileTyping({ focusLost: false }).endsOnFocusLoss).toBe(false)
  })
})

describe('backgrounded', () => {
  it('masks secrets and covers the task switcher without a name', () => {
    const app = backgrounded({ backgroundMinutes: 1 })
    expect(app.masksRevealedSecrets).toBe(true)
    expect(app.showsATaskSwitcherCover).toBe(true)
    expect(app.locksAfterMinutes).toBe(BACKGROUND_LOCK_MINUTES)
    expect(app.theCoverCarriesNoItemName).toBe(true)
    expect(app.coverIsBestEffort).toBe(true)
  })
})

describe('narrowScreen', () => {
  it('keeps groups whole and never changes the value', () => {
    const screen = narrowScreen()
    expect(screen.wrapsInGroups).toBe(true)
    expect(screen.splitsAGroupAcrossLines).toBe(false)
    expect(screen.typeIsLargeEnough).toBe(true)
    expect(screen.aLongSecretScrolls).toBe(true)
    expect(screen.changesTheValue).toBe(false)
  })
})
