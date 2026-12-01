/**
 * Calendar entries kept private (spec 27.28, ENC-1284..1291).
 *
 * A private entry keeps its title, place and notes inside ciphertext and shows
 * others a busy block; the time range is the only plain field. Nothing here
 * encrypts or geocodes: callers supply the fields and the times.
 */

export const PRIVATE_CALENDAR_LIMITS = [
  'aPrivateEntryCannotHideTheTimeOfABlock',
  'aPrivateEntryCannotStopAnInviteeCopying',
  'aPrivateEntryCannotHideChangesFromTheServer',
  'aPrivateEntryCannotHideAReminderFromANearbyScreen',
  'aPrivateEntryCannotStopAMapAppLearningAPlace',
  'aPrivateEntryCannotHideWhenAPersonIsBusy',
] as const

export function privateCalendarLimits(): readonly string[] {
  return PRIVATE_CALENDAR_LIMITS
}

export type PrivateEntry = {
  title: string
  place: string
  notes: string
  startsAt: number
  endsAt: number
  fullyPrivate: boolean
}

/** ENC-1284: only the time range is plain, and a fully private entry makes no block. */
export function entryShape(entry: PrivateEntry): {
  plainFields: readonly string[]
  encryptedFields: readonly string[]
  busyBlock: { startsAt: number; endsAt: number } | null
  blockShowsTitle: false
  timeOfBlockCanHintAtActivity: true
} {
  return {
    plainFields: ['startsAt', 'endsAt'],
    encryptedFields: ['title', 'place', 'notes'],
    busyBlock: entry.fullyPrivate ? null : { startsAt: entry.startsAt, endsAt: entry.endsAt },
    blockShowsTitle: false,
    timeOfBlockCanHintAtActivity: true,
  }
}

/** ENC-1285: an invite wraps the key to the invitee and others see only the block. */
export function invite(input: { inviteeHoldsWrap: boolean; removed: boolean }): {
  inviteeSeesFields: boolean
  nonInviteeReadsEntry: false
  removedInviteeLosesWrap: boolean
  hostSeesWhoHasAWrap: true
  inviteeCanCopy: true
} {
  return {
    inviteeSeesFields: input.inviteeHoldsWrap && !input.removed,
    nonInviteeReadsEntry: false,
    removedInviteeLosesWrap: input.removed,
    hostSeesWhoHasAWrap: true,
    inviteeCanCopy: true,
  }
}

/** ENC-1286: a place is text and is never turned into coordinates on save. */
export function place(input: { tapped: boolean; travelTimeAllowed: boolean }): {
  storedAsText: true
  sentToMapServiceOnSave: false
  mapLinkMadeOnDevice: boolean
  travelTimeUsesDevice: boolean
  mapAppLearnsPlaceWhenOpened: boolean
} {
  return {
    storedAsText: true,
    sentToMapServiceOnSave: false,
    mapLinkMadeOnDevice: input.tapped,
    travelTimeUsesDevice: input.tapped && input.travelTimeAllowed,
    mapAppLearnsPlaceWhenOpened: input.tapped,
  }
}

/** ENC-1287: a reminder shows a fixed line and a time and no title. */
export function reminder(input: { locked: boolean; allowedWhileLocked: boolean }): {
  local: true
  line: { key: 'vault.calendar.soon'; holdsTitle: false }
  showsWhileLocked: boolean
  canBeTurnedOff: true
} {
  return {
    local: true,
    line: { key: 'vault.calendar.soon', holdsTitle: false },
    showsWhileLocked: input.allowedWhileLocked && input.locked,
    canBeTurnedOff: true,
  }
}

/** ENC-1288: two records sync, and a title change sends no plain data. */
export function syncShape(input: { titleChanged: boolean; timeChanged: boolean }): {
  records: 2
  titleChangeSendsPlainData: false
  timeChangeUpdatesBoth: boolean
  conflictKeepsBoth: true
  serverSeesHowOften: true
} {
  return {
    records: 2,
    titleChangeSendsPlainData: false,
    timeChangeUpdatesBoth: input.timeChanged,
    conflictKeepsBoth: true,
    serverSeesHowOften: true,
  }
}

/** ENC-1289: a feed shows private entries as busy blocks only. */
export function feedEntry(input: { fullyPrivate: boolean }): {
  inFeed: boolean
  shows: 'busy' | null
  holdsTitle: false
} {
  return {
    inFeed: !input.fullyPrivate,
    shows: input.fullyPrivate ? null : 'busy',
    holdsTitle: false,
  }
}

/** ENC-1290: search over private entries is local and empty while locked. */
export function entrySearch(input: { locked: boolean; matches: number }): {
  results: number
  titlesAfterUnlock: true
  logsQueries: false
} {
  return {
    results: input.locked ? 0 : input.matches,
    titlesAfterUnlock: true,
    logsQueries: false,
  }
}
