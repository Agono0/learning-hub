import { describe, expect, it } from 'vitest'
import {
  SURFACE_CLIPBOARD_SECONDS,
  SURFACE_LABEL_KEY,
  SURFACE_LIMITS,
  SURFACE_WIDGET_REFRESH_MINUTES,
  accessibilityTree,
  appSwitcherCover,
  clipboardCopy,
  notificationAction,
  shareSheet,
  surfaceLabel,
  surfaceLimits,
  widget,
} from '../src/vault'

describe('surface limits', () => {
  it('states the six things an outside surface cannot promise', () => {
    expect(surfaceLimits()).toEqual(SURFACE_LIMITS)
    expect(SURFACE_LIMITS.length).toBe(6)
    expect(SURFACE_CLIPBOARD_SECONDS).toBe(60)
    expect(SURFACE_WIDGET_REFRESH_MINUTES).toBe(1)
  })
})

describe('surfaceLabel', () => {
  it('is one fixed label with no count and no id', () => {
    const label = surfaceLabel()
    expect(label.labelKey).toBe(SURFACE_LABEL_KEY)
    expect(label.sameForEveryVaultEvent).toBe(true)
    expect(label.carriesACount).toBe(false)
    expect(label.carriesAnItemId).toBe(false)
    expect(label.offersToShowMore).toBe(false)
  })
})

describe('widget', () => {
  it('runs without the key and refreshes after a lock', () => {
    const w = widget()
    expect(w.runsWithoutTheKey).toBe(true)
    expect(w.canRequestTheKey).toBe(false)
    expect(w.cachedDataHoldsVaultIds).toBe(false)
    expect(w.openButtonShowsAnItemName).toBe(false)
    expect(w.refreshesAfterALockInMinutes).toBe(SURFACE_WIDGET_REFRESH_MINUTES)
  })
})

describe('shareSheet', () => {
  it('donates nothing and refuses a shortcut', () => {
    const sheet = shareSheet()
    expect(sheet.donatesAVaultItem).toBe(false)
    expect(sheet.addsToRecents).toBe(false)
    expect(sheet.platformIndexesVaultItems).toBe(false)
    expect(sheet.shortcutToAVaultItemRefused).toBe(true)
    expect(sheet.shortcutRefusalNamesAReason).toBe(true)
  })
})

describe('notificationAction', () => {
  it('registers no action on a vault thread', () => {
    const vault = notificationAction({ vaultThread: true })
    expect(vault.actionRegistered).toBe(false)
    expect(vault.tapOpensTheLockState).toBe(true)
    expect(vault.readsOnlyAfterUnlock).toBe(true)
    expect(vault.aWatchShowsTheFixedLabel).toBe(true)
    expect(notificationAction({ vaultThread: false }).actionRegistered).toBe(true)
  })
})

describe('appSwitcherCover', () => {
  it('covers the snapshot before it is taken', () => {
    const needed = appSwitcherCover({ itemOpen: true, backgrounded: true })
    expect(needed.coverApplied).toBe(true)
    expect(needed.appliedBeforeTheSnapshot).toBe(true)
    expect(needed.coverShowsOnlyTheAppName).toBe(true)
    expect(needed.removedAfterAnUnlock).toBe(true)
    expect(appSwitcherCover({ itemOpen: false, backgrounded: true }).coverApplied).toBe(false)
    expect(appSwitcherCover({ itemOpen: true, backgrounded: false }).coverApplied).toBe(false)
  })
})

describe('clipboardCopy', () => {
  it('clears only after the period and only while it still holds the value', () => {
    expect(clipboardCopy({ secondsSinceCopy: 30, stillHoldsTheValue: true }).cleared).toBe(false)
    expect(clipboardCopy({ secondsSinceCopy: 60, stillHoldsTheValue: true }).cleared).toBe(true)
    expect(clipboardCopy({ secondsSinceCopy: 90, stillHoldsTheValue: false }).cleared).toBe(false)
    const copy = clipboardCopy({ secondsSinceCopy: 0, stillHoldsTheValue: true })
    expect(copy.expiresAfterSeconds).toBe(SURFACE_CLIPBOARD_SECONDS)
    expect(copy.markedPrivateWhereSupported).toBe(true)
    expect(copy.dragRefused).toBe(true)
    expect(copy.tracksAPasteElsewhere).toBe(false)
  })
})

describe('accessibilityTree', () => {
  it('exposes one label and no title while locked', () => {
    const locked = accessibilityTree({ unlocked: false })
    expect(locked.labels).toEqual([SURFACE_LABEL_KEY])
    expect(locked.carriesATitle).toBe(false)
    expect(locked.voiceCommandAsksForUnlock).toBe(true)
    const unlocked = accessibilityTree({ unlocked: true })
    expect(unlocked.carriesATitle).toBe(true)
    expect(unlocked.voiceCommandAsksForUnlock).toBe(false)
  })
})
