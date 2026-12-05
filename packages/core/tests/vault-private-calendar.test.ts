import { describe, expect, it } from 'vitest'
import {
  PRIVATE_CALENDAR_LIMITS,
  entrySearch,
  entryShape,
  feedEntry,
  invite,
  place,
  privateCalendarLimits,
  reminder,
  syncShape,
  type PrivateEntry,
} from '../src/private-vault'

const HOUR = 60 * 60 * 1000
const T0 = 1_800_000_000_000

const entry: PrivateEntry = {
  title: 'Dentist',
  place: 'Clinic on Nile Street',
  notes: 'bring the old x-ray',
  startsAt: T0,
  endsAt: T0 + HOUR,
  fullyPrivate: false,
}

describe('private calendar limits', () => {
  it('lists the six things a private entry cannot hide', () => {
    expect(privateCalendarLimits()).toEqual(PRIVATE_CALENDAR_LIMITS)
    expect(PRIVATE_CALENDAR_LIMITS.length).toBe(6)
    expect(PRIVATE_CALENDAR_LIMITS).toContain('aPrivateEntryCannotHideTheTimeOfABlock')
  })

  it('returns the same list on every call', () => {
    expect(privateCalendarLimits()).toBe(PRIVATE_CALENDAR_LIMITS)
  })
})

describe('entryShape', () => {
  it('keeps only the time range in the clear', () => {
    const shape = entryShape(entry)
    expect(shape.plainFields).toEqual(['startsAt', 'endsAt'])
    expect(shape.encryptedFields).toEqual(['title', 'place', 'notes'])
  })

  it('shows others a busy block without the title', () => {
    const shape = entryShape(entry)
    expect(shape.busyBlock).toEqual({ startsAt: T0, endsAt: T0 + HOUR })
    expect(shape.blockShowsTitle).toBe(false)
  })

  it('makes no block at all for a fully private entry', () => {
    expect(entryShape({ ...entry, fullyPrivate: true }).busyBlock).toBeNull()
  })

  it('admits that the time of a block can hint at the activity', () => {
    expect(entryShape(entry).timeOfBlockCanHintAtActivity).toBe(true)
  })
})

describe('invite', () => {
  it('shows the fields to an invitee who holds a wrap', () => {
    const invited = invite({ inviteeHoldsWrap: true, removed: false })
    expect(invited.inviteeSeesFields).toBe(true)
    expect(invited.nonInviteeReadsEntry).toBe(false)
  })

  it('hides the fields from anyone without a wrap', () => {
    expect(invite({ inviteeHoldsWrap: false, removed: false }).inviteeSeesFields).toBe(false)
  })

  it('drops the wrap when the invitee is removed', () => {
    const removed = invite({ inviteeHoldsWrap: true, removed: true })
    expect(removed.inviteeSeesFields).toBe(false)
    expect(removed.removedInviteeLosesWrap).toBe(true)
  })

  it('lets the host see who holds a wrap and lets an invitee copy', () => {
    const invited = invite({ inviteeHoldsWrap: true, removed: false })
    expect(invited.hostSeesWhoHasAWrap).toBe(true)
    expect(invited.inviteeCanCopy).toBe(true)
  })
})

describe('place', () => {
  it('stores the place as text and sends nothing to a map service on save', () => {
    const stored = place({ tapped: false, travelTimeAllowed: false })
    expect(stored.storedAsText).toBe(true)
    expect(stored.sentToMapServiceOnSave).toBe(false)
  })

  it('makes the map link on the device only when the place is tapped', () => {
    expect(place({ tapped: false, travelTimeAllowed: true }).mapLinkMadeOnDevice).toBe(false)
    expect(place({ tapped: true, travelTimeAllowed: false }).mapLinkMadeOnDevice).toBe(true)
  })

  it('works out travel time on the device and only when allowed', () => {
    expect(place({ tapped: true, travelTimeAllowed: true }).travelTimeUsesDevice).toBe(true)
    expect(place({ tapped: true, travelTimeAllowed: false }).travelTimeUsesDevice).toBe(false)
  })

  it('says a map app learns the place once the link is opened', () => {
    expect(place({ tapped: true, travelTimeAllowed: false }).mapAppLearnsPlaceWhenOpened).toBe(true)
    expect(place({ tapped: false, travelTimeAllowed: false }).mapAppLearnsPlaceWhenOpened).toBe(
      false,
    )
  })
})

describe('reminder', () => {
  it('is local and shows a fixed line with no title', () => {
    const soon = reminder({ locked: false, allowedWhileLocked: false })
    expect(soon.local).toBe(true)
    expect(soon.line).toEqual({ key: 'vault.calendar.soon', holdsTitle: false })
  })

  it('shows while locked only when the entry allows it', () => {
    expect(reminder({ locked: true, allowedWhileLocked: true }).showsWhileLocked).toBe(true)
    expect(reminder({ locked: true, allowedWhileLocked: false }).showsWhileLocked).toBe(false)
  })

  it('does not show a locked reminder on an unlocked device', () => {
    expect(reminder({ locked: false, allowedWhileLocked: true }).showsWhileLocked).toBe(false)
  })

  it('can be turned off', () => {
    expect(reminder({ locked: false, allowedWhileLocked: false }).canBeTurnedOff).toBe(true)
  })
})

describe('syncShape', () => {
  it('keeps two records for an entry', () => {
    const sync = syncShape({ titleChanged: true, timeChanged: true })
    expect(sync.records).toBe(2)
  })

  it('sends no plain data when only the title changes', () => {
    const sync = syncShape({ titleChanged: true, timeChanged: false })
    expect(sync.titleChangeSendsPlainData).toBe(false)
    expect(sync.timeChangeUpdatesBoth).toBe(false)
  })

  it('updates both records when the time changes', () => {
    expect(syncShape({ titleChanged: false, timeChanged: true }).timeChangeUpdatesBoth).toBe(true)
  })

  it('keeps both sides of a conflict and admits the server sees how often', () => {
    const sync = syncShape({ titleChanged: true, timeChanged: true })
    expect(sync.conflictKeepsBoth).toBe(true)
    expect(sync.serverSeesHowOften).toBe(true)
  })
})

describe('feedEntry', () => {
  it('puts a normal entry in the feed as a busy block', () => {
    const feed = feedEntry({ fullyPrivate: false })
    expect(feed.inFeed).toBe(true)
    expect(feed.shows).toBe('busy')
    expect(feed.holdsTitle).toBe(false)
  })

  it('leaves a fully private entry out of the feed', () => {
    const feed = feedEntry({ fullyPrivate: true })
    expect(feed.inFeed).toBe(false)
    expect(feed.shows).toBeNull()
  })
})

describe('entrySearch', () => {
  it('finds nothing while the vault is locked', () => {
    expect(entrySearch({ locked: true, matches: 4 }).results).toBe(0)
  })

  it('finds matches after unlock', () => {
    expect(entrySearch({ locked: false, matches: 4 }).results).toBe(4)
  })

  it('searches locally and logs no queries', () => {
    const search = entrySearch({ locked: false, matches: 1 })
    expect(search.titlesAfterUnlock).toBe(true)
    expect(search.logsQueries).toBe(false)
  })
})
