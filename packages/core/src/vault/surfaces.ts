/**
 * A vault item on the lock screen, a widget or a notification (spec 27.104, ENC-1028..1035).
 *
 * Outside surfaces show a fixed label and nothing else: no title, no body, no count
 * of vault items and no item id. The label is the same for every vault event so two
 * events cannot be told apart from a lock screen.
 */

export const SURFACE_LIMITS = [
  'cannotStopAPersonReadingAScreenOverAShoulder',
  'cannotControlAPlatformThatKeepsASnapshot',
  'cannotRemoveWhatThePersonPastedElsewhere',
  'cannotHideThatANotificationArrived',
  'cannotControlAConnectedWatchesSettings',
  'cannotClearAClipboardManager',
] as const

export const SURFACE_LABEL_KEY = 'vault.surface.changed'
export const SURFACE_CLIPBOARD_SECONDS = 60
export const SURFACE_WIDGET_REFRESH_MINUTES = 1

export function surfaceLimits(): readonly string[] {
  return SURFACE_LIMITS
}

/** ENC-1028: a surface carries one fixed label and nothing else. */
export function surfaceLabel(): {
  labelKey: string
  sameForEveryVaultEvent: true
  carriesACount: false
  carriesAnItemId: false
  offersToShowMore: false
} {
  return {
    labelKey: SURFACE_LABEL_KEY,
    sameForEveryVaultEvent: true,
    carriesACount: false,
    carriesAnItemId: false,
    offersToShowMore: false,
  }
}

/** ENC-1029: a widget never reads the vault. */
export function widget(): {
  runsWithoutTheKey: true
  canRequestTheKey: false
  cachedDataHoldsVaultIds: false
  openButtonShowsAnItemName: false
  refreshesAfterALockInMinutes: number
} {
  return {
    runsWithoutTheKey: true,
    canRequestTheKey: false,
    cachedDataHoldsVaultIds: false,
    openButtonShowsAnItemName: false,
    refreshesAfterALockInMinutes: SURFACE_WIDGET_REFRESH_MINUTES,
  }
}

/** ENC-1030: no donation to system suggestions, and no recents entry. */
export function shareSheet(): {
  donatesAVaultItem: false
  addsToRecents: false
  platformIndexesVaultItems: false
  shortcutToAVaultItemRefused: true
  shortcutRefusalNamesAReason: true
} {
  return {
    donatesAVaultItem: false,
    addsToRecents: false,
    platformIndexesVaultItems: false,
    shortcutToAVaultItemRefused: true,
    shortcutRefusalNamesAReason: true,
  }
}

/** ENC-1031: a notification action never acts on a vault thread. */
export function notificationAction(input: { vaultThread: boolean }): {
  actionRegistered: boolean
  tapOpensTheLockState: boolean
  readsOnlyAfterUnlock: true
  aWatchShowsTheFixedLabel: true
} {
  return {
    actionRegistered: !input.vaultThread,
    tapOpensTheLockState: input.vaultThread,
    readsOnlyAfterUnlock: true,
    aWatchShowsTheFixedLabel: true,
  }
}

/** ENC-1032: the app switcher snapshot is covered before it is taken. */
export function appSwitcherCover(input: { itemOpen: boolean; backgrounded: boolean }): {
  coverApplied: boolean
  appliedBeforeTheSnapshot: boolean
  coverShowsOnlyTheAppName: true
  removedAfterAnUnlock: true
} {
  const needed = input.itemOpen && input.backgrounded
  return {
    coverApplied: needed,
    appliedBeforeTheSnapshot: needed,
    coverShowsOnlyTheAppName: true,
    removedAfterAnUnlock: true,
  }
}

/** ENC-1033: a copied value expires in sixty seconds, and drag is refused. */
export function clipboardCopy(input: { secondsSinceCopy: number; stillHoldsTheValue: boolean }): {
  expiresAfterSeconds: number
  markedPrivateWhereSupported: true
  cleared: boolean
  dragRefused: true
  tracksAPasteElsewhere: false
} {
  const expired = input.secondsSinceCopy >= SURFACE_CLIPBOARD_SECONDS
  return {
    expiresAfterSeconds: SURFACE_CLIPBOARD_SECONDS,
    markedPrivateWhereSupported: true,
    cleared: expired && input.stillHoldsTheValue,
    dragRefused: true,
    tracksAPasteElsewhere: false,
  }
}

/** ENC-1034: a reader speaks a fixed label while locked. */
export function accessibilityTree(input: { unlocked: boolean }): {
  labels: readonly string[]
  carriesATitle: boolean
  voiceCommandAsksForUnlock: boolean
} {
  if (!input.unlocked) {
    return { labels: [SURFACE_LABEL_KEY], carriesATitle: false, voiceCommandAsksForUnlock: true }
  }
  return { labels: [], carriesATitle: true, voiceCommandAsksForUnlock: false }
}
