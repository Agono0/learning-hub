/**
 * A secret that opens only later (spec 27.28, ENC-1196..1203).
 *
 * A time lock is a rule of the app, not of cryptography: the item stays
 * encrypted and the app refuses to show it before the date, while the key sits
 * on the device the whole time. These rules say how the date is stored and
 * checked, who can cancel, and what the lock still tells anyone who looks.
 * Nothing here reads a clock: callers supply the times.
 */

export const CANCEL_WAIT_HOURS = 24
export const DEAD_DROP_MIN_DAYS = 90
export const DEAD_DROP_WARN_DAYS = 30

export const TIME_LOCK_LIMITS = [
  'aTimeLockCannotStopAPersonWithTheKeyAndTools',
  'aTimeLockCannotBeExactOnAnOfflineDevice',
  'aTimeLockCannotHideThatAnItemExists',
  'aTimeLockCannotStopAMistakenRelease',
  'aTimeLockCannotMakeAClockHonest',
  'aTimeLockCannotProtectAnItemAfterRelease',
] as const

export function timeLockLimits(): readonly string[] {
  return TIME_LOCK_LIMITS
}

export type ReleaseTime = { utc: number; zone: string }

/** ENC-1196: the item stays encrypted and the app refuses to show it early. */
export function lockState(input: {
  releaseUtc: number
  nowUtc: number
  online: boolean
  serverNowUtc: number | null
}): {
  reveals: boolean
  signedDate: true
  storedInItem: true
  checkedAgainstServer: boolean
  statesAppRule: true
  keyStillOnDevice: true
} {
  const reference = input.online && input.serverNowUtc !== null ? input.serverNowUtc : input.nowUtc
  return {
    reveals: reference >= input.releaseUtc,
    signedDate: true,
    storedInItem: true,
    checkedAgainstServer: input.online && input.serverNowUtc !== null,
    statesAppRule: true,
    keyStillOnDevice: true,
  }
}

/** ENC-1201: the date is stored in UTC with the chosen zone and shown in the viewer's zone. */
export function releaseDate(input: { utc: number; zone: string }): {
  stored: number
  storedZone: string
  shownInViewerZone: true
  daylightSavingShiftsStoredTime: false
  pickerShowsUtc: true
} {
  return {
    stored: input.utc,
    storedZone: input.zone,
    shownInViewerZone: true,
    daylightSavingShiftsStoredTime: false,
    pickerShowsUtc: true,
  }
}

/** ENC-1197: releasing at the date, with a fixed notice and no title in it. */
export function release(input: { atUtc: number; nowUtc: number; askedForNotice: boolean }): {
  opened: boolean
  notice: { key: 'vault.lock.readableNow'; holdsTitle: false } | null
  loggedById: true
  needsExtraStep: false
} {
  const opened = input.nowUtc >= input.atUtc
  return {
    opened,
    notice:
      opened && input.askedForNotice ? { key: 'vault.lock.readableNow', holdsTitle: false } : null,
    loggedById: true,
    needsExtraStep: false,
  }
}

export function secondCondition(): { allowed: true; example: 'confirm' } {
  return { allowed: true, example: 'confirm' }
}

/** ENC-1198: cancelling a lock waits a day and tells every member. */
export function cancelLock(input: {
  startedAtUtc: number
  nowUtc: number
  childAccount: boolean
  stopped: boolean
}): {
  opensImmediately: false
  waitHours: number
  cancelsAtUtc: number
  tellsEveryMember: true
  canBeStopped: boolean
  childCanCancel: boolean
} {
  const waitMs = CANCEL_WAIT_HOURS * 60 * 60 * 1000
  return {
    opensImmediately: false,
    waitHours: CANCEL_WAIT_HOURS,
    cancelsAtUtc: input.startedAtUtc + waitMs,
    tellsEveryMember: true,
    canBeStopped: !input.stopped,
    childCanCancel: !input.childAccount,
  }
}

/** ENC-1199: a lock left for someone else, wrapped to them from the start. */
export function lockForSomeoneElse(input: {
  recipientHoldsWrap: boolean
  removed: boolean
  nowUtc: number
  releaseUtc: number
}): {
  recipientHasKeyFromStart: boolean
  labelFixed: { key: 'vault.lock.waiting' }
  titleShown: false
  senderCanCancelBeforeRelease: boolean
  losesWrapWhenRemoved: boolean
} {
  return {
    recipientHasKeyFromStart: input.recipientHoldsWrap && !input.removed,
    labelFixed: { key: 'vault.lock.waiting' },
    titleShown: false,
    senderCanCancelBeforeRelease: input.nowUtc < input.releaseUtc,
    losesWrapWhenRemoved: input.removed,
  }
}

/** ENC-1200: a dead drop after a long silence from the owner. */
export function deadDrop(input: {
  periodDays: number
  daysSinceOwnerSignIn: number
  ownerCancelled: boolean
}): {
  periodAllowed: boolean
  warnWeekly: boolean
  releases: boolean
  ownerCanCancel: true
} {
  const allowed = input.periodDays >= DEAD_DROP_MIN_DAYS
  const silence = input.daysSinceOwnerSignIn >= input.periodDays
  const inWarnWindow = input.daysSinceOwnerSignIn >= input.periodDays - DEAD_DROP_WARN_DAYS
  return {
    periodAllowed: allowed,
    warnWeekly: allowed && inWarnWindow && !silence,
    releases: allowed && silence && !input.ownerCancelled,
    ownerCanCancel: true,
  }
}

/** ENC-1202: a locked item shows an icon and a date and no other detail. */
export function lockedItemView(input: {
  itemAllowsTitle: boolean
  dateHiddenFromRecipient: boolean
}): {
  showsIcon: true
  showsDate: boolean
  showsTitle: boolean
  inSearch: false
} {
  return {
    showsIcon: true,
    showsDate: !input.dateHiddenFromRecipient,
    showsTitle: input.itemAllowsTitle,
    inSearch: false,
  }
}
