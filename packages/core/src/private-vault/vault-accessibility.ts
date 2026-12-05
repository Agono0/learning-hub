/**
 * Using the vault without sight (spec 27.43, ENC-420..427).
 *
 * Every unlock path can be completed with a screen reader, state changes are
 * announced politely, nothing depends on motion, controls meet the platform's
 * minimum size, the web client works from the keyboard, errors say what to do,
 * and the vault works at the largest text size. Screen protection never locks
 * out the assistive tools a person depends on without saying so first. Nothing
 * here renders or measures: callers supply the platform, the text size and the
 * protection state.
 */

export const MIN_TOUCH_POINTS = 44
export const MIN_TOUCH_DP = 48
export const PIN_KEY_POINTS = 56
export const PIN_KEY_GAP_POINTS = 8
export const OPEN_TRANSITION_MS = 200
export const MIN_FOCUS_CONTRAST = 3

export const ACCESSIBILITY_RULES = [
  'labelsNameTheActionNotTheShape',
  'pinEntryAnnouncesPositionOnly',
  'platformAuthenticationComesFirstInReadingOrder',
  'errorsAreAnnouncedAndShownInTheSameWords',
  'noAnnouncementCarriesItemContent',
] as const

export function accessibilityRules(): readonly string[] {
  return ACCESSIBILITY_RULES
}

/** ENC-420: the unlock screen with a screen reader alone. */
export function unlockScreen(input: { platformAuthenticationAvailable: boolean }): {
  labelsNameTheAction: true
  announcesPositionNotValue: true
  platformAuthenticationFirst: boolean
  focusOrderMatchesVisualOrder: true
  errorAnnouncedOnceWithAttemptsLeft: true
  dragOrSwipeIsTheOnlyRoute: false
  testedWithThePlatformsOwnReader: true
} {
  return {
    labelsNameTheAction: true,
    announcesPositionNotValue: true,
    platformAuthenticationFirst: input.platformAuthenticationAvailable,
    focusOrderMatchesVisualOrder: true,
    errorAnnouncedOnceWithAttemptsLeft: true,
    dragOrSwipeIsTheOnlyRoute: false,
    testedWithThePlatformsOwnReader: true,
  }
}

/** ENC-421: what is announced, and what is never announced. */
export function announcements(input: {
  event: 'lock' | 'unlock' | 'itemOpened' | 'decryptFailed' | 'saveFailed' | 'saved'
  automaticSaveWhileTyping: boolean
}): {
  politeStatus: boolean
  interruptiveAlert: boolean
  includesItemContent: false
  titleAndLabelThenStop: boolean
  suppressed: boolean
  textComesFromTheLanguageFiles: true
} {
  const polite = input.event !== 'decryptFailed'
  const suppressed = input.event === 'saved' && input.automaticSaveWhileTyping
  return {
    politeStatus: polite,
    interruptiveAlert: !polite,
    includesItemContent: false,
    titleAndLabelThenStop: input.event === 'itemOpened',
    suppressed,
    textComesFromTheLanguageFiles: true,
  }
}

/** ENC-422: a still equivalent for every animation. */
export function reducedMotion(input: { reduceMotion: boolean }): {
  everyAnimationHasAStillEquivalent: true
  stillReplacesTheStateChange: true
  wrongPinUsesTextAndAnnouncement: true
  blursOrFadesBehindTheUnlock: false
  autoplaysMedia: false
  transitionMs: number
  loadingIsStaticWithALabel: boolean
  readFromThePlatformEachStart: true
} {
  return {
    everyAnimationHasAStillEquivalent: true,
    stillReplacesTheStateChange: true,
    wrongPinUsesTextAndAnnouncement: true,
    blursOrFadesBehindTheUnlock: false,
    autoplaysMedia: false,
    transitionMs: input.reduceMotion ? 0 : OPEN_TRANSITION_MS,
    loadingIsStaticWithALabel: input.reduceMotion,
    readFromThePlatformEachStart: true,
  }
}

/** ENC-423: touch targets, reach and the largest text size. */
export function touchTargets(input: { platform: 'ios' | 'android'; largestTextSize: boolean }): {
  minimumPoints: number
  primaryActionInTheLowerThird: true
  pinKeyPoints: number
  pinKeyGapPoints: number
  longPressIsTheOnlyRoute: false
  destructiveIsSeparated: true
  scalesKeysNotGaps: boolean
  checkedByAnAutomatedTest: true
} {
  return {
    minimumPoints: input.platform === 'ios' ? MIN_TOUCH_POINTS : MIN_TOUCH_DP,
    primaryActionInTheLowerThird: true,
    pinKeyPoints: PIN_KEY_POINTS,
    pinKeyGapPoints: PIN_KEY_GAP_POINTS,
    longPressIsTheOnlyRoute: false,
    destructiveIsSeparated: true,
    scalesKeysNotGaps: input.largestTextSize,
    checkedByAnAutomatedTest: true,
  }
}

/** ENC-424: the web client from the keyboard alone. */
export function keyboardOnly(): {
  everyActionReachableByTab: true
  focusVisibleAtContrast: number
  pinFieldAcceptsTypedDigits: true
  focusTrappedInModals: true
  escapeClosesOnlyNonDestructive: true
  shortcutsListedOnAHelpPanel: true
  skipLinkToTheItemList: true
  walkedByAnAutomatedTest: true
} {
  return {
    everyActionReachableByTab: true,
    focusVisibleAtContrast: MIN_FOCUS_CONTRAST,
    pinFieldAcceptsTypedDigits: true,
    focusTrappedInModals: true,
    escapeClosesOnlyNonDestructive: true,
    shortcutsListedOnAHelpPanel: true,
    skipLinkToTheItemList: true,
    walkedByAnAutomatedTest: true,
  }
}

/** ENC-425: an error a person can act on. */
export function actionableError(input: { repeats: number }): {
  hasATitleASentenceAndAnAction: true
  announcedAndShownInTheSameWords: true
  showsARawException: false
  codeInAKeyboardReachableDetailsLine: true
  actionIsARealRoute: true
  showsACountForRepeats: boolean
  textReviewedAsCopy: true
} {
  return {
    hasATitleASentenceAndAnAction: true,
    announcedAndShownInTheSameWords: true,
    showsARawException: false,
    codeInAKeyboardReachableDetailsLine: true,
    actionIsARealRoute: true,
    showsACountForRepeats: input.repeats > 1,
    textReviewedAsCopy: true,
  }
}

/** ENC-426: the largest text size and two hundred percent zoom. */
export function largeText(input: { zoomPercent: number }): {
  reflowsWithoutHorizontalScroll: boolean
  unlockControlsAllVisible: boolean
  textInsideImages: false
  bodyTextAtThePlatformDefault: true
  tablesScrollAsAWhole: true
  meaningIconsHaveTextLabels: true
  assertedByALayoutTest: true
} {
  return {
    reflowsWithoutHorizontalScroll: input.zoomPercent <= 200,
    unlockControlsAllVisible: true,
    textInsideImages: false,
    bodyTextAtThePlatformDefault: true,
    tablesScrollAsAWhole: true,
    meaningIconsHaveTextLabels: true,
    assertedByALayoutTest: true,
  }
}

/** ENC-427: screen protection never silently locks out assistive tools. */
export function screenProtection(input: { usesAScreenReader: boolean }): {
  statesWhichFeaturesItAffects: true
  warnsBeforeEnabling: boolean
  blocksTheReaderOutright: false
  canTurnItOffForTheSession: true
  revertsAtTheNextUnlock: true
  listsTheStatePerPlatform: true
} {
  return {
    statesWhichFeaturesItAffects: true,
    warnsBeforeEnabling: input.usesAScreenReader,
    blocksTheReaderOutright: false,
    canTurnItOffForTheSession: true,
    revertsAtTheNextUnlock: true,
    listsTheStatePerPlatform: true,
  }
}
