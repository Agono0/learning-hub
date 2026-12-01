import { describe, expect, it } from 'vitest'
import {
  QUICK_HIDE_AVAILABLE_ON_EVERY_SCREEN,
  SHARE_RECHECK_SECONDS,
  WINDOW_LIMITS,
  besideTheVault,
  dragAndDrop,
  lockedVaultDrop,
  printing,
  screenShare,
  secondDisplay,
  twoWindows,
  webWindow,
  windowLimits,
} from '../src/private-vault'

describe('window limits', () => {
  it('states the five things a window cannot promise', () => {
    expect(windowLimits()).toEqual(WINDOW_LIMITS)
    expect(WINDOW_LIMITS.length).toBe(5)
    expect(WINDOW_LIMITS).toContain('anotherAppInSplitViewCanSeeTheScreen')
  })

  it('returns the same list on every call', () => {
    expect(windowLimits()).toBe(WINDOW_LIMITS)
  })
})

describe('besideTheVault', () => {
  it('never claims the screen is private and says another app can see it', () => {
    const beside = besideTheVault({ platformCoversOnlyItsWindow: true })
    expect(beside.claimsTheScreenIsPrivate).toBe(false)
    expect(beside.settingsSayAnotherAppCanSeeIt).toBe(true)
    expect(beside.coversOnlyItsOwnWindowInSplitView).toBe(true)
    expect(beside.coversTheWholeWindow).toBe(false)
  })

  it('offers a quick hide that does not lock and clears on unlock, not on a timer', () => {
    const beside = besideTheVault({ platformCoversOnlyItsWindow: false })
    expect(QUICK_HIDE_AVAILABLE_ON_EVERY_SCREEN).toBe(true)
    expect(beside.quickHideWithoutLocking).toBe(true)
    expect(beside.quickHideReachableByKeyboard).toBe(true)
    expect(beside.clearsOnUnlockOrDeliberateShow).toBe(true)
    expect(beside.clearsOnATimer).toBe(false)
    expect(beside.asksWhatElseIsOpen).toBe(false)
  })
})

describe('dragAndDrop', () => {
  it('says a drag out leaves the vault and keeps no copy', () => {
    const drag = dragAndDrop({ sameWorkspace: true, draggedOut: true, dragOutEnabled: true })
    expect(drag.saysTheCopyLeavesTheVaultBeforeTheFirstDrag).toBe(true)
    expect(drag.keepsACopyOfWhatItDraggedOut).toBe(false)
    expect(drag.dragInEncryptsOnDrop).toBe(true)
    expect(drag.keepsAReferenceToTheSource).toBe(false)
  })

  it('treats a same workspace drag as a copy and refuses a cross workspace drag', () => {
    expect(
      dragAndDrop({ sameWorkspace: true, draggedOut: true, dragOutEnabled: true })
        .sameWorkspaceDragIsACopy,
    ).toBe(true)
    expect(
      dragAndDrop({ sameWorkspace: false, draggedOut: true, dragOutEnabled: true })
        .crossWorkspaceDragRefused,
    ).toBe(true)
  })

  it('lets drag out be turned off while the title still drags as a reference', () => {
    const off = dragAndDrop({ sameWorkspace: true, draggedOut: true, dragOutEnabled: false })
    expect(off.dragOutAllowed).toBe(false)
    expect(off.titleStillDragsAsAReference).toBe(true)
  })
})

describe('screenShare', () => {
  it('marks a share without blocking reading', () => {
    const share = screenShare({ platformReportsShares: true, sharing: true })
    expect(share.markerShown).toBe(true)
    expect(share.blocksReading).toBe(false)
    expect(share.appearsBeforeContentIsDrawn).toBe(true)
    expect(share.loggedAsASecurityEvent).toBe(false)
  })

  it('rechecks every thirty seconds and ends only when the share ends', () => {
    const share = screenShare({ platformReportsShares: true, sharing: true })
    expect(SHARE_RECHECK_SECONDS).toBe(30)
    expect(share.recheckSeconds).toBe(30)
    expect(share.dismissedByEndingTheShareOnly).toBe(true)
    expect(screenShare({ platformReportsShares: true, sharing: false }).markerShown).toBe(false)
  })

  it('shows no marker where the platform cannot report a share', () => {
    expect(screenShare({ platformReportsShares: false, sharing: true }).markerShown).toBe(false)
    expect(
      screenShare({ platformReportsShares: false, sharing: true })
        .showsNoMarkerWhenThePlatformCannotReport,
    ).toBe(true)
  })
})

describe('secondDisplay', () => {
  it('covers a second display where the platform allows and says so where it does not', () => {
    const covered = secondDisplay({ platformCanProtectIt: true })
    expect(covered.protectionAppliesPerDisplay).toBe(true)
    expect(covered.saysSoOncePerSessionBeforeContent).toBe(false)
    const open = secondDisplay({ platformCanProtectIt: false })
    expect(open.protectionAppliesPerDisplay).toBe(false)
    expect(open.saysSoOncePerSessionBeforeContent).toBe(true)
  })

  it('treats external keyboard input as the persons and never sends content to an inactive display', () => {
    const display = secondDisplay({ platformCanProtectIt: false })
    expect(display.treatsExternalKeyboardInputAsThePersons).toBe(true)
    expect(display.hardwareShortcutForQuickHide).toBe(true)
    expect(display.sendsContentToAnInactiveDisplayWithoutAction).toBe(false)
    expect(display.projectorShareTreatedAsAShare).toBe(true)
    expect(display.settingsSayWhichDisplaysAreCovered).toBe(true)
  })
})

describe('twoWindows', () => {
  it('shares one unlock state and locks both from either window', () => {
    const both = twoWindows({ windows: 2, lastWindowLostFocus: false })
    expect(both.sharesTheUnlockState).toBe(true)
    expect(both.asksForThePinAgain).toBe(false)
    expect(both.lockInEitherLocksBoth).toBe(true)
  })

  it('starts the timer when the last window loses focus and never merges editors', () => {
    const both = twoWindows({ windows: 2, lastWindowLostFocus: true })
    expect(both.timerStartsWhenTheLastWindowLosesFocus).toBe(true)
    expect(both.mergesTwoOpenEditors).toBe(false)
    expect(both.secondSaveBecomesAConflict).toBe(true)
    expect(both.closesWithoutLockingWhileAnotherRemains).toBe(true)
  })

  it('does not lock on closing one window while another remains', () => {
    expect(
      twoWindows({ windows: 1, lastWindowLostFocus: false })
        .closesWithoutLockingWhileAnotherRemains,
    ).toBe(false)
  })
})

describe('lockedVaultDrop', () => {
  it('refuses a drop and offers no drag while locked', () => {
    const locked = lockedVaultDrop({ locked: true })
    expect(locked.refusesTheDrop).toBe(true)
    expect(locked.canStartADrag).toBe(false)
    expect(locked.storesTheDroppedFile).toBe(false)
    expect(locked.queuesFromTheDockIcon).toBe(false)
  })

  it('checks at the drop and never opens the unlock screen mid gesture', () => {
    const locked = lockedVaultDrop({ locked: true })
    expect(locked.checksAtTheDrop).toBe(true)
    expect(locked.opensTheUnlockScreenAutomatically).toBe(false)
    expect(lockedVaultDrop({ locked: false }).refusesTheDrop).toBe(false)
    expect(lockedVaultDrop({ locked: false }).canStartADrag).toBe(true)
  })
})

describe('printing', () => {
  it('says once that the print job is outside the vault', () => {
    expect(printing({ teamLabelRequired: false, firstPrint: true }).oneTimeStatement).toBe(true)
    expect(printing({ teamLabelRequired: false, firstPrint: false }).oneTimeStatement).toBe(false)
  })

  it('confirms a labelled item, prints the body only and keeps no output', () => {
    const print = printing({ teamLabelRequired: true, firstPrint: true })
    expect(print.needsAConfirmationNamingTheLabel).toBe(true)
    expect(print.printsTheBodyOnly).toBe(true)
    expect(print.keepsTheOutput).toBe(false)
    expect(print.deletesTheTemporaryFile).toBe(true)
    expect(print.fetchesARemoteOnlyBodyFirst).toBe(true)
    expect(print.refusedWhileLocked).toBe(true)
  })
})

describe('webWindow', () => {
  it('keeps keys in memory, locks a hidden tab and never titles the tab with an item', () => {
    const web = webWindow()
    expect(web.writesVaultContentToPersistentStorage).toBe(false)
    expect(web.keysStayInMemory).toBe(true)
    expect(web.locksAfterHiddenMinutes).toBe(15)
    expect(web.tabTitleCarriesAnItemTitle).toBe(false)
    expect(web.tabTitleShowsALockedState).toBe(true)
    expect(web.restoreComesBackLocked).toBe(true)
    expect(web.dragFollowsTheDragRules).toBe(true)
  })
})
