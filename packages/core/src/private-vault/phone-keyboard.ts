/**
 * A secret typed on a phone keyboard (spec 27.92, ENC-910..919).
 *
 * A secret field is marked as a password field and turns off autocorrect,
 * autocapitalization and spell check. A third party keyboard can ignore every one
 * of those settings, and the product cannot see which keyboard is in use.
 */

export const PHONE_KEYBOARD_LIMITS = [
  'cannotControlAThirdPartyKeyboardItsDictionaryOrItsCloudSync',
  'cannotStopAScreenshotWithoutACaptureBlock',
  'cannotStopThePlatformManagerCapturingATypedSecret',
  'cannotReachAPhoneClipboardHistory',
  'cannotDetectACameraOrAPersonLooking',
  'cannotGuaranteeTheTaskSwitcherCover',
] as const

export const BACKGROUND_LOCK_MINUTES = 5
export const REVEAL_SECONDS = 30

export function phoneKeyboardLimits(): readonly string[] {
  return PHONE_KEYBOARD_LIMITS
}

/** ENC-910: secret fields refuse suggestions. */
export function secretField(): {
  markedAsAPassword: true
  autocorrectOff: true
  autocapitalizationOff: true
  spellCheckOff: true
  suppressesTheSuggestionStrip: true
  aSearchFieldSuggests: true
  detectsTheKeyboard: false
} {
  return {
    markedAsAPassword: true,
    autocorrectOff: true,
    autocapitalizationOff: true,
    spellCheckOff: true,
    suppressesTheSuggestionStrip: true,
    aSearchFieldSuggests: true,
    detectsTheKeyboard: false,
  }
}

/** ENC-911: a keyboard that keeps a personal dictionary. */
export function keyboardDictionary(): {
  clearsTheDictionary: false
  namesTheDictionaryInTheHelp: true
  offersTheRevealPath: true
  suggestsAKeyboardWithoutCloudSync: true
} {
  return {
    clearsTheDictionary: false,
    namesTheDictionaryInTheHelp: true,
    offersTheRevealPath: true,
    suggestsAKeyboardWithoutCloudSync: true,
  }
}

/** ENC-912: a paste into a phone field. */
export function pasteIntoAPhoneField(): {
  allowed: true
  createsACopyEvent: false
  appliesTheFieldRules: true
  theClipboardHistoryMayKeepIt: true
  canClearTheClipboardWhereAllowed: true
} {
  return {
    allowed: true,
    createsACopyEvent: false,
    appliesTheFieldRules: true,
    theClipboardHistoryMayKeepIt: true,
    canClearTheClipboardWhereAllowed: true,
  }
}

/** ENC-913: a phone screen that is watched. */
export function captureBlock(input: { platformSupportsIt: boolean; secretRevealed: boolean }): {
  flagSet: boolean
  clearedWhenTheRevealCloses: true
  detectsAScreenshot: false
  helpSaysAScreenshotCanCapture: boolean
} {
  return {
    flagSet: input.platformSupportsIt && input.secretRevealed,
    clearedWhenTheRevealCloses: true,
    detectsAScreenshot: false,
    helpSaysAScreenshotCanCapture: !input.platformSupportsIt,
  }
}

/** ENC-914: a phone that suggests a secret as a saved password. */
export function platformPasswordManager(): {
  handsASecretToTheManager: false
  marksTheFieldAgainstASavePrompt: true
  theManagerMayStillPrompt: true
  suggestsDeclining: true
} {
  return {
    handsASecretToTheManager: false,
    marksTheFieldAgainstASavePrompt: true,
    theManagerMayStillPrompt: true,
    suggestsDeclining: true,
  }
}

/** ENC-915: a phone keyboard with a cloud sync. */
export function cloudSyncedKeyboard(): {
  namesTheRisk: true
  namesAVendor: false
  answerIsTheRevealAndCopyPath: true
  blocksTheKeyboard: false
} {
  return {
    namesTheRisk: true,
    namesAVendor: false,
    answerIsTheRevealAndCopyPath: true,
    blocksTheKeyboard: false,
  }
}

/** ENC-916: a phone field that a person wants to see while typing. */
export function revealWhileTyping(input: { focusLost: boolean }): {
  needsAPressAndHold: true
  endsOnFocusLoss: boolean
  endsAfterSeconds: number
  changesTheValue: false
  storesTheRevealState: false
} {
  return {
    needsAPressAndHold: true,
    endsOnFocusLoss: input.focusLost,
    endsAfterSeconds: REVEAL_SECONDS,
    changesTheValue: false,
    storesTheRevealState: false,
  }
}

/** ENC-917: a phone app that is backgrounded. */
export function backgrounded(input: { backgroundMinutes: number }): {
  masksRevealedSecrets: true
  showsATaskSwitcherCover: true
  locksAfterMinutes: number
  theCoverCarriesNoItemName: true
  coverIsBestEffort: true
} {
  return {
    masksRevealedSecrets: true,
    showsATaskSwitcherCover: true,
    locksAfterMinutes: BACKGROUND_LOCK_MINUTES,
    theCoverCarriesNoItemName: true,
    coverIsBestEffort: true,
  }
}

/** ENC-918: a phone with a small screen. */
export function narrowScreen(): {
  wrapsInGroups: true
  splitsAGroupAcrossLines: false
  typeIsLargeEnough: true
  aLongSecretScrolls: true
  changesTheValue: false
} {
  return {
    wrapsInGroups: true,
    splitsAGroupAcrossLines: false,
    typeIsLargeEnough: true,
    aLongSecretScrolls: true,
    changesTheValue: false,
  }
}
