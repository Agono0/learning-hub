import { describe, expect, it } from 'vitest'
import {
  CANCEL_WAIT_HOURS,
  DEAD_DROP_MIN_DAYS,
  DEAD_DROP_WARN_DAYS,
  TIME_LOCK_LIMITS,
  cancelLock,
  deadDrop,
  lockForSomeoneElse,
  lockState,
  lockedItemView,
  release,
  releaseDate,
  secondCondition,
  timeLockLimits,
} from '../src/private-vault'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const T0 = 1_800_000_000_000

describe('time lock limits', () => {
  it('lists the six things a lock cannot do', () => {
    expect(timeLockLimits()).toEqual(TIME_LOCK_LIMITS)
    expect(TIME_LOCK_LIMITS.length).toBe(6)
    expect(TIME_LOCK_LIMITS).toContain('aTimeLockCannotStopAPersonWithTheKeyAndTools')
  })

  it('returns the same list on every call', () => {
    expect(timeLockLimits()).toBe(TIME_LOCK_LIMITS)
  })
})

describe('lockState', () => {
  it('stays shut before the release time', () => {
    const state = lockState({ releaseUtc: T0 + DAY, nowUtc: T0, online: true, serverNowUtc: T0 })
    expect(state.reveals).toBe(false)
    expect(state.keyStillOnDevice).toBe(true)
    expect(state.statesAppRule).toBe(true)
  })

  it('opens at and after the release time', () => {
    expect(lockState({ releaseUtc: T0, nowUtc: T0, online: true, serverNowUtc: T0 }).reveals).toBe(
      true,
    )
    expect(
      lockState({ releaseUtc: T0, nowUtc: T0 + 1, online: false, serverNowUtc: null }).reveals,
    ).toBe(true)
  })

  it('uses the server clock when online and the device clock when offline', () => {
    const behind = lockState({
      releaseUtc: T0 + HOUR,
      nowUtc: T0 + 2 * HOUR,
      online: true,
      serverNowUtc: T0,
    })
    expect(behind.reveals).toBe(false)
    expect(behind.checkedAgainstServer).toBe(true)

    const offline = lockState({
      releaseUtc: T0 + HOUR,
      nowUtc: T0 + 2 * HOUR,
      online: false,
      serverNowUtc: null,
    })
    expect(offline.reveals).toBe(true)
    expect(offline.checkedAgainstServer).toBe(false)
  })

  it('never claims the date or the key left the item', () => {
    const state = lockState({ releaseUtc: T0, nowUtc: T0, online: true, serverNowUtc: T0 })
    expect(state.signedDate).toBe(true)
    expect(state.storedInItem).toBe(true)
  })
})

describe('releaseDate', () => {
  it('stores UTC with the chosen zone and shows the viewer their own zone', () => {
    const date = releaseDate({ utc: T0, zone: 'Africa/Cairo' })
    expect(date.stored).toBe(T0)
    expect(date.storedZone).toBe('Africa/Cairo')
    expect(date.shownInViewerZone).toBe(true)
  })

  it('does not move the stored instant when daylight saving shifts', () => {
    const before = releaseDate({ utc: T0, zone: 'Europe/London' })
    const after = releaseDate({ utc: T0, zone: 'Europe/London' })
    expect(before.stored).toBe(after.stored)
    expect(before.daylightSavingShiftsStoredTime).toBe(false)
    expect(before.pickerShowsUtc).toBe(true)
  })
})

describe('release', () => {
  it('opens at the date without an extra step', () => {
    const opened = release({ atUtc: T0, nowUtc: T0, askedForNotice: true })
    expect(opened.opened).toBe(true)
    expect(opened.needsExtraStep).toBe(false)
    expect(opened.loggedById).toBe(true)
  })

  it('sends a fixed notice that carries no title', () => {
    const opened = release({ atUtc: T0, nowUtc: T0 + 1, askedForNotice: true })
    expect(opened.notice).toEqual({ key: 'vault.lock.readableNow', holdsTitle: false })
  })

  it('sends nothing when the person did not ask for a notice', () => {
    const opened = release({ atUtc: T0, nowUtc: T0 + 1, askedForNotice: false })
    expect(opened.notice).toBeNull()
  })

  it('stays shut and silent before the date', () => {
    const early = release({ atUtc: T0 + DAY, nowUtc: T0, askedForNotice: true })
    expect(early.opened).toBe(false)
    expect(early.notice).toBeNull()
  })

  it('allows a second condition such as a confirmation', () => {
    expect(secondCondition()).toEqual({ allowed: true, example: 'confirm' })
  })
})

describe('cancelLock', () => {
  it('waits a day before the item opens', () => {
    const cancelled = cancelLock({
      startedAtUtc: T0,
      nowUtc: T0,
      childAccount: false,
      stopped: false,
    })
    expect(cancelled.opensImmediately).toBe(false)
    expect(cancelled.waitHours).toBe(CANCEL_WAIT_HOURS)
    expect(cancelled.cancelsAtUtc).toBe(T0 + CANCEL_WAIT_HOURS * HOUR)
  })

  it('tells every member and can be stopped', () => {
    const cancelled = cancelLock({
      startedAtUtc: T0,
      nowUtc: T0,
      childAccount: false,
      stopped: false,
    })
    expect(cancelled.tellsEveryMember).toBe(true)
    expect(cancelled.canBeStopped).toBe(true)
  })

  it('marks a stop that already happened', () => {
    const cancelled = cancelLock({
      startedAtUtc: T0,
      nowUtc: T0,
      childAccount: false,
      stopped: true,
    })
    expect(cancelled.canBeStopped).toBe(false)
  })

  it('does not let a child account cancel', () => {
    const cancelled = cancelLock({
      startedAtUtc: T0,
      nowUtc: T0,
      childAccount: true,
      stopped: false,
    })
    expect(cancelled.childCanCancel).toBe(false)
  })
})

describe('lockForSomeoneElse', () => {
  it('wraps the key to the recipient from the start', () => {
    const lock = lockForSomeoneElse({
      recipientHoldsWrap: true,
      removed: false,
      nowUtc: T0,
      releaseUtc: T0 + DAY,
    })
    expect(lock.recipientHasKeyFromStart).toBe(true)
    expect(lock.titleShown).toBe(false)
    expect(lock.labelFixed).toEqual({ key: 'vault.lock.waiting' })
  })

  it('lets the sender cancel before the release', () => {
    expect(
      lockForSomeoneElse({
        recipientHoldsWrap: true,
        removed: false,
        nowUtc: T0,
        releaseUtc: T0 + DAY,
      }).senderCanCancelBeforeRelease,
    ).toBe(true)
    expect(
      lockForSomeoneElse({
        recipientHoldsWrap: true,
        removed: false,
        nowUtc: T0 + DAY,
        releaseUtc: T0 + DAY,
      }).senderCanCancelBeforeRelease,
    ).toBe(false)
  })

  it('drops the wrap when the recipient is removed', () => {
    const removed = lockForSomeoneElse({
      recipientHoldsWrap: true,
      removed: true,
      nowUtc: T0,
      releaseUtc: T0 + DAY,
    })
    expect(removed.recipientHasKeyFromStart).toBe(false)
    expect(removed.losesWrapWhenRemoved).toBe(true)
  })
})

describe('deadDrop', () => {
  it('needs a period of at least the minimum', () => {
    expect(
      deadDrop({ periodDays: 30, daysSinceOwnerSignIn: 40, ownerCancelled: false }).periodAllowed,
    ).toBe(false)
    expect(
      deadDrop({ periodDays: DEAD_DROP_MIN_DAYS, daysSinceOwnerSignIn: 0, ownerCancelled: false })
        .periodAllowed,
    ).toBe(true)
  })

  it('warns weekly in the window before the period ends', () => {
    const warning = deadDrop({
      periodDays: DEAD_DROP_MIN_DAYS,
      daysSinceOwnerSignIn: DEAD_DROP_MIN_DAYS - DEAD_DROP_WARN_DAYS,
      ownerCancelled: false,
    })
    expect(warning.warnWeekly).toBe(true)
    expect(warning.releases).toBe(false)
  })

  it('releases after the silence passes the period', () => {
    const released = deadDrop({
      periodDays: DEAD_DROP_MIN_DAYS,
      daysSinceOwnerSignIn: DEAD_DROP_MIN_DAYS,
      ownerCancelled: false,
    })
    expect(released.releases).toBe(true)
    expect(released.warnWeekly).toBe(false)
  })

  it('does not release when the owner cancelled', () => {
    const cancelled = deadDrop({
      periodDays: DEAD_DROP_MIN_DAYS,
      daysSinceOwnerSignIn: DEAD_DROP_MIN_DAYS + 5,
      ownerCancelled: true,
    })
    expect(cancelled.releases).toBe(false)
    expect(cancelled.ownerCanCancel).toBe(true)
  })

  it('does not release on a period below the minimum even after long silence', () => {
    const short = deadDrop({ periodDays: 7, daysSinceOwnerSignIn: 400, ownerCancelled: false })
    expect(short.releases).toBe(false)
    expect(short.warnWeekly).toBe(false)
  })
})

describe('lockedItemView', () => {
  it('shows an icon and a date and stays out of search', () => {
    const view = lockedItemView({ itemAllowsTitle: false, dateHiddenFromRecipient: false })
    expect(view.showsIcon).toBe(true)
    expect(view.showsDate).toBe(true)
    expect(view.inSearch).toBe(false)
  })

  it('hides the date when the sender hid it from the recipient', () => {
    expect(lockedItemView({ itemAllowsTitle: true, dateHiddenFromRecipient: true }).showsDate).toBe(
      false,
    )
  })

  it('shows a title only when the item allows one', () => {
    expect(
      lockedItemView({ itemAllowsTitle: true, dateHiddenFromRecipient: false }).showsTitle,
    ).toBe(true)
    expect(
      lockedItemView({ itemAllowsTitle: false, dateHiddenFromRecipient: false }).showsTitle,
    ).toBe(false)
  })
})
