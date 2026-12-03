/**
 * Split screen and other windows (spec 27.50, ENC-490..497).
 *
 * The vault assumes another app can see the same screen and says so. Dragging
 * out decrypts only what was dragged and the copy lives outside the vault;
 * dragging in encrypts on drop. A screen share is marked where the platform
 * reports one, a second display is named as outside the protection, two windows
 * on one vault share one lock, and a locked vault refuses drops. Nothing here
 * renders, captures or prints: callers supply the platform state and the counts.
 */

export const SHARE_RECHECK_SECONDS = 30
export const QUICK_HIDE_AVAILABLE_ON_EVERY_SCREEN = true

export const WINDOW_LIMITS = [
  'anotherAppInSplitViewCanSeeTheScreen',
  'aScreenshotTakenWhileTheVaultIsVisibleIsOutsideTheApp',
  'aDragOutLandsInTheDropTargetsOwnStorage',
  'aSecondDisplayIsOutsideTheProtectionWhereThePlatformCannotCoverIt',
  'aPrintJobIsStoredByThePrintSystem',
] as const

export function windowLimits(): readonly string[] {
  return WINDOW_LIMITS
}

/** ENC-490: content next to the vault, and the quick hide. */
export function besideTheVault(input: { platformCoversOnlyItsWindow: boolean }): {
  claimsTheScreenIsPrivate: false
  settingsSayAnotherAppCanSeeIt: true
  coversTheWholeWindow: boolean
  coversOnlyItsOwnWindowInSplitView: boolean
  quickHideWithoutLocking: true
  quickHideReachableByKeyboard: true
  asksWhatElseIsOpen: false
  clearsOnUnlockOrDeliberateShow: true
  clearsOnATimer: false
} {
  return {
    claimsTheScreenIsPrivate: false,
    settingsSayAnotherAppCanSeeIt: true,
    coversTheWholeWindow: !input.platformCoversOnlyItsWindow,
    coversOnlyItsOwnWindowInSplitView: input.platformCoversOnlyItsWindow,
    quickHideWithoutLocking: QUICK_HIDE_AVAILABLE_ON_EVERY_SCREEN,
    quickHideReachableByKeyboard: true,
    asksWhatElseIsOpen: false,
    clearsOnUnlockOrDeliberateShow: true,
    clearsOnATimer: false,
  }
}

/** ENC-491: dragging out, dragging in, and what is refused. */
export function dragAndDrop(input: {
  sameWorkspace: boolean
  draggedOut: boolean
  dragOutEnabled: boolean
}): {
  saysTheCopyLeavesTheVaultBeforeTheFirstDrag: true
  keepsACopyOfWhatItDraggedOut: false
  dragInEncryptsOnDrop: true
  keepsAReferenceToTheSource: false
  sameWorkspaceDragIsACopy: boolean
  crossWorkspaceDragRefused: boolean
  dragOutAllowed: boolean
  titleStillDragsAsAReference: boolean
} {
  return {
    saysTheCopyLeavesTheVaultBeforeTheFirstDrag: true,
    keepsACopyOfWhatItDraggedOut: false,
    dragInEncryptsOnDrop: true,
    keepsAReferenceToTheSource: false,
    sameWorkspaceDragIsACopy: input.draggedOut && input.sameWorkspace,
    crossWorkspaceDragRefused: input.draggedOut && !input.sameWorkspace,
    dragOutAllowed: input.dragOutEnabled,
    titleStillDragsAsAReference: input.draggedOut && !input.dragOutEnabled,
  }
}

/** ENC-492: a screen share is marked, not blocked. */
export function screenShare(input: { platformReportsShares: boolean; sharing: boolean }): {
  markerShown: boolean
  blocksReading: false
  appearsBeforeContentIsDrawn: true
  recheckSeconds: number
  dismissedByEndingTheShareOnly: true
  loggedAsASecurityEvent: false
  showsNoMarkerWhenThePlatformCannotReport: boolean
} {
  const shown = input.platformReportsShares && input.sharing
  return {
    markerShown: shown,
    blocksReading: false,
    appearsBeforeContentIsDrawn: true,
    recheckSeconds: SHARE_RECHECK_SECONDS,
    dismissedByEndingTheShareOnly: true,
    loggedAsASecurityEvent: false,
    showsNoMarkerWhenThePlatformCannotReport: !input.platformReportsShares,
  }
}

/** ENC-493: an external keyboard and a second screen. */
export function secondDisplay(input: { platformCanProtectIt: boolean }): {
  protectionAppliesPerDisplay: boolean
  saysSoOncePerSessionBeforeContent: boolean
  treatsExternalKeyboardInputAsThePersons: true
  hardwareShortcutForQuickHide: true
  sendsContentToAnInactiveDisplayWithoutAction: false
  projectorShareTreatedAsAShare: true
  settingsSayWhichDisplaysAreCovered: true
} {
  return {
    protectionAppliesPerDisplay: input.platformCanProtectIt,
    saysSoOncePerSessionBeforeContent: !input.platformCanProtectIt,
    treatsExternalKeyboardInputAsThePersons: true,
    hardwareShortcutForQuickHide: true,
    sendsContentToAnInactiveDisplayWithoutAction: false,
    projectorShareTreatedAsAShare: true,
    settingsSayWhichDisplaysAreCovered: true,
  }
}

/** ENC-494: two windows on one vault share one unlock state and one lock. */
export function twoWindows(input: { windows: number; lastWindowLostFocus: boolean }): {
  sharesTheUnlockState: true
  asksForThePinAgain: false
  lockInEitherLocksBoth: boolean
  timerStartsWhenTheLastWindowLosesFocus: boolean
  mergesTwoOpenEditors: false
  secondSaveBecomesAConflict: true
  closesWithoutLockingWhileAnotherRemains: boolean
} {
  return {
    sharesTheUnlockState: true,
    asksForThePinAgain: false,
    lockInEitherLocksBoth: input.windows > 1,
    timerStartsWhenTheLastWindowLosesFocus: input.lastWindowLostFocus,
    mergesTwoOpenEditors: false,
    secondSaveBecomesAConflict: true,
    closesWithoutLockingWhileAnotherRemains: input.windows > 1,
  }
}

/** ENC-495: a locked vault accepts no drop and offers no drag. */
export function lockedVaultDrop(input: { locked: boolean }): {
  refusesTheDrop: boolean
  storesTheDroppedFile: false
  canStartADrag: boolean
  checksAtTheDrop: true
  opensTheUnlockScreenAutomatically: false
  queuesFromTheDockIcon: false
} {
  return {
    refusesTheDrop: input.locked,
    storesTheDroppedFile: false,
    canStartADrag: !input.locked,
    checksAtTheDrop: true,
    opensTheUnlockScreenAutomatically: false,
    queuesFromTheDockIcon: false,
  }
}

/** ENC-496: printing is a copy the vault does not control. */
export function printing(input: { teamLabelRequired: boolean; firstPrint: boolean }): {
  oneTimeStatement: boolean
  needsAConfirmationNamingTheLabel: boolean
  printsTheBodyOnly: true
  networkPrinterTreatedAsAShare: true
  keepsTheOutput: false
  deletesTheTemporaryFile: true
  fetchesARemoteOnlyBodyFirst: true
  refusedWhileLocked: true
} {
  return {
    oneTimeStatement: input.firstPrint,
    needsAConfirmationNamingTheLabel: input.teamLabelRequired,
    printsTheBodyOnly: true,
    networkPrinterTreatedAsAShare: true,
    keepsTheOutput: false,
    deletesTheTemporaryFile: true,
    fetchesARemoteOnlyBodyFirst: true,
    refusedWhileLocked: true,
  }
}

/** ENC-497: the web client in a browser window. */
export function webWindow(): {
  writesVaultContentToPersistentStorage: false
  keysStayInMemory: true
  locksAfterHiddenMinutes: number
  tabTitleShowsALockedState: true
  tabTitleCarriesAnItemTitle: false
  restoreComesBackLocked: true
  dragFollowsTheDragRules: true
} {
  return {
    writesVaultContentToPersistentStorage: false,
    keysStayInMemory: true,
    locksAfterHiddenMinutes: 15,
    tabTitleShowsALockedState: true,
    tabTitleCarriesAnItemTitle: false,
    restoreComesBackLocked: true,
    dragFollowsTheDragRules: true,
  }
}
