import { describe, expect, it } from 'vitest'
import {
  ACCESSIBILITY_RULES,
  MIN_FOCUS_CONTRAST,
  MIN_TOUCH_DP,
  MIN_TOUCH_POINTS,
  OPEN_TRANSITION_MS,
  PIN_KEY_GAP_POINTS,
  PIN_KEY_POINTS,
  accessibilityRules,
  actionableError,
  announcements,
  keyboardOnly,
  largeText,
  reducedMotion,
  screenProtection,
  touchTargets,
  unlockScreen,
} from '../src/private-vault'

describe('accessibility rules', () => {
  it('names the five rules that hold on every platform', () => {
    expect(accessibilityRules()).toEqual(ACCESSIBILITY_RULES)
    expect(ACCESSIBILITY_RULES.length).toBe(5)
    expect(ACCESSIBILITY_RULES).toContain('noAnnouncementCarriesItemContent')
  })

  it('returns the same list on every call', () => {
    expect(accessibilityRules()).toBe(ACCESSIBILITY_RULES)
  })
})

describe('unlockScreen', () => {
  it('puts platform authentication first when it is available', () => {
    const screen = unlockScreen({ platformAuthenticationAvailable: true })
    expect(screen.platformAuthenticationFirst).toBe(true)
    expect(screen.labelsNameTheAction).toBe(true)
    expect(screen.announcesPositionNotValue).toBe(true)
    expect(
      unlockScreen({ platformAuthenticationAvailable: false }).platformAuthenticationFirst,
    ).toBe(false)
  })

  it('announces an error once with the attempts left and never needs a drag', () => {
    const screen = unlockScreen({ platformAuthenticationAvailable: false })
    expect(screen.errorAnnouncedOnceWithAttemptsLeft).toBe(true)
    expect(screen.dragOrSwipeIsTheOnlyRoute).toBe(false)
    expect(screen.focusOrderMatchesVisualOrder).toBe(true)
    expect(screen.testedWithThePlatformsOwnReader).toBe(true)
  })
})

describe('announcements', () => {
  it('announces lock and unlock politely and failures as alerts', () => {
    expect(announcements({ event: 'lock', automaticSaveWhileTyping: false }).politeStatus).toBe(
      true,
    )
    expect(
      announcements({ event: 'decryptFailed', automaticSaveWhileTyping: false }).interruptiveAlert,
    ).toBe(true)
  })

  it('never announces content', () => {
    const opened = announcements({ event: 'itemOpened', automaticSaveWhileTyping: false })
    expect(opened.includesItemContent).toBe(false)
    expect(opened.titleAndLabelThenStop).toBe(true)
    expect(opened.textComesFromTheLanguageFiles).toBe(true)
  })

  it('suppresses a saved announcement during continuous typing', () => {
    expect(announcements({ event: 'saved', automaticSaveWhileTyping: true }).suppressed).toBe(true)
    expect(announcements({ event: 'saved', automaticSaveWhileTyping: false }).suppressed).toBe(
      false,
    )
  })
})

describe('reducedMotion', () => {
  it('swaps instantly when motion is reduced and keeps the state change', () => {
    expect(reducedMotion({ reduceMotion: true }).transitionMs).toBe(0)
    expect(reducedMotion({ reduceMotion: false }).transitionMs).toBe(OPEN_TRANSITION_MS)
    expect(reducedMotion({ reduceMotion: true }).stillReplacesTheStateChange).toBe(true)
    expect(reducedMotion({ reduceMotion: true }).loadingIsStaticWithALabel).toBe(true)
  })

  it('never blurs behind the unlock and never autoplays media', () => {
    const still = reducedMotion({ reduceMotion: false })
    expect(still.blursOrFadesBehindTheUnlock).toBe(false)
    expect(still.autoplaysMedia).toBe(false)
    expect(still.wrongPinUsesTextAndAnnouncement).toBe(true)
    expect(still.readFromThePlatformEachStart).toBe(true)
  })
})

describe('touchTargets', () => {
  it('uses the platform minimum', () => {
    expect(MIN_TOUCH_POINTS).toBe(44)
    expect(MIN_TOUCH_DP).toBe(48)
    expect(touchTargets({ platform: 'ios', largestTextSize: false }).minimumPoints).toBe(44)
    expect(touchTargets({ platform: 'android', largestTextSize: false }).minimumPoints).toBe(48)
  })

  it('sizes the pin keys for a tremor and scales keys not gaps at the largest text', () => {
    const targets = touchTargets({ platform: 'ios', largestTextSize: true })
    expect(PIN_KEY_POINTS).toBe(56)
    expect(PIN_KEY_GAP_POINTS).toBe(8)
    expect(targets.pinKeyPoints).toBe(56)
    expect(targets.pinKeyGapPoints).toBe(8)
    expect(targets.scalesKeysNotGaps).toBe(true)
    expect(touchTargets({ platform: 'ios', largestTextSize: false }).scalesKeysNotGaps).toBe(false)
  })

  it('keeps destructive controls apart and needs no long press', () => {
    const targets = touchTargets({ platform: 'android', largestTextSize: false })
    expect(targets.longPressIsTheOnlyRoute).toBe(false)
    expect(targets.destructiveIsSeparated).toBe(true)
    expect(targets.primaryActionInTheLowerThird).toBe(true)
    expect(targets.checkedByAnAutomatedTest).toBe(true)
  })
})

describe('keyboardOnly', () => {
  it('reaches everything by tab with a visible focus ring', () => {
    const keyboard = keyboardOnly()
    expect(keyboard.everyActionReachableByTab).toBe(true)
    expect(MIN_FOCUS_CONTRAST).toBe(3)
    expect(keyboard.focusVisibleAtContrast).toBe(3)
    expect(keyboard.pinFieldAcceptsTypedDigits).toBe(true)
  })

  it('traps focus in modals, keeps escape away from destructive confirmations and offers a skip link', () => {
    const keyboard = keyboardOnly()
    expect(keyboard.focusTrappedInModals).toBe(true)
    expect(keyboard.escapeClosesOnlyNonDestructive).toBe(true)
    expect(keyboard.skipLinkToTheItemList).toBe(true)
    expect(keyboard.shortcutsListedOnAHelpPanel).toBe(true)
    expect(keyboard.walkedByAnAutomatedTest).toBe(true)
  })
})

describe('actionableError', () => {
  it('has a title, a sentence and an action and never a raw exception', () => {
    const error = actionableError({ repeats: 1 })
    expect(error.hasATitleASentenceAndAnAction).toBe(true)
    expect(error.showsARawException).toBe(false)
    expect(error.actionIsARealRoute).toBe(true)
    expect(error.announcedAndShownInTheSameWords).toBe(true)
  })

  it('shows a count when it repeats and keeps the code in a details line', () => {
    expect(actionableError({ repeats: 3 }).showsACountForRepeats).toBe(true)
    expect(actionableError({ repeats: 1 }).showsACountForRepeats).toBe(false)
    expect(actionableError({ repeats: 1 }).codeInAKeyboardReachableDetailsLine).toBe(true)
    expect(actionableError({ repeats: 1 }).textReviewedAsCopy).toBe(true)
  })
})

describe('largeText', () => {
  it('reflows at two hundred percent and clips nothing at the largest text', () => {
    expect(largeText({ zoomPercent: 200 }).reflowsWithoutHorizontalScroll).toBe(true)
    expect(largeText({ zoomPercent: 250 }).reflowsWithoutHorizontalScroll).toBe(false)
    expect(largeText({ zoomPercent: 200 }).unlockControlsAllVisible).toBe(true)
  })

  it('never renders text inside an image and labels meaningful icons', () => {
    const layout = largeText({ zoomPercent: 200 })
    expect(layout.textInsideImages).toBe(false)
    expect(layout.meaningIconsHaveTextLabels).toBe(true)
    expect(layout.tablesScrollAsAWhole).toBe(true)
    expect(layout.assertedByALayoutTest).toBe(true)
  })
})

describe('screenProtection', () => {
  it('warns a screen reader user before enabling a setting that would block it', () => {
    expect(screenProtection({ usesAScreenReader: true }).warnsBeforeEnabling).toBe(true)
    expect(screenProtection({ usesAScreenReader: false }).warnsBeforeEnabling).toBe(false)
  })

  it('never blocks the reader outright and can be turned off for one session', () => {
    const protection = screenProtection({ usesAScreenReader: true })
    expect(protection.blocksTheReaderOutright).toBe(false)
    expect(protection.canTurnItOffForTheSession).toBe(true)
    expect(protection.revertsAtTheNextUnlock).toBe(true)
    expect(protection.statesWhichFeaturesItAffects).toBe(true)
    expect(protection.listsTheStatePerPlatform).toBe(true)
  })
})
