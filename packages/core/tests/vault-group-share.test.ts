import { describe, expect, it } from 'vitest'
import {
  GROUP_SHARE_LIMITS,
  GROUP_WAITING_DAYS,
  GROUP_WRAP_PASS,
  addedMember,
  failedWrap,
  groupKeyQuestion,
  groupShareLimits,
  groupShareUnderAHold,
  largeGroup,
  leftTheGroup,
  memberWithoutADevice,
  removedMember,
  wrapsPerMember,
} from '../src/private-vault'

describe('group share limits', () => {
  it('states the six things a group share cannot promise', () => {
    expect(groupShareLimits()).toEqual(GROUP_SHARE_LIMITS)
    expect(GROUP_SHARE_LIMITS.length).toBe(6)
    expect(GROUP_WRAP_PASS).toBe(200)
  })
})

describe('wrapsPerMember', () => {
  it('keeps one wrap per member and no group key', () => {
    expect(wrapsPerMember({ members: 5 }).wraps).toBe(5)
    const wraps = wrapsPerMember({ members: 5 })
    expect(wraps.theWrapListIsTheAudience).toBe(true)
    expect(wraps.oneSharedGroupKey).toBe(false)
    expect(wraps.removingAWrapRotatesTheKey).toBe(false)
    expect(wraps.aMemberWithoutAWrapWaits).toBe(true)
  })
})

describe('addedMember', () => {
  it('waits while no key holder is online and never duplicates', () => {
    const waiting = addedMember({ keyHolderOnline: false })
    expect(waiting.queuesOneWrap).toBe(true)
    expect(waiting.runsWhenAKeyHolderIsOnline).toBe(false)
    expect(waiting.showsTheWaitingState).toBe(true)
    expect(waiting.aSecondPassDuplicates).toBe(false)
    expect(waiting.recordsTheGroupAndTheMember).toBe(true)
  })

  it('runs a pass when a key holder is online', () => {
    const online = addedMember({ keyHolderOnline: true })
    expect(online.runsWhenAKeyHolderIsOnline).toBe(true)
    expect(online.showsTheWaitingState).toBe(false)
  })
})

describe('removedMember', () => {
  it('deletes the wrap and leaves the item key alone', () => {
    const removed = removedMember({ rotationRequested: false, editingSessionOpen: false })
    expect(removed.deletesTheWrapRow).toBe(true)
    expect(removed.rotatesTheItemKey).toBe(false)
    expect(removed.aCachedCopyStillOpens).toBe(true)
    expect(removed.defersRotationDuringASession).toBe(false)
    expect(removed.recordsTheMemberCounts).toBe(false)
  })

  it('defers a rotation during an open editing session', () => {
    const deferred = removedMember({ rotationRequested: true, editingSessionOpen: true })
    expect(deferred.defersRotationDuringASession).toBe(true)
    expect(deferred.rotatesTheItemKey).toBe(true)
    expect(deferred.aCachedCopyStillOpens).toBe(false)
    expect(deferred.recordsTheMemberCounts).toBe(true)
  })
})

describe('largeGroup', () => {
  it('takes several passes and lets earlier members read', () => {
    const partial = largeGroup({ members: 450, wrapped: 200 })
    expect(partial.passes).toBe(3)
    expect(partial.passLimit).toBe(GROUP_WRAP_PASS)
    expect(partial.earlierMembersRead).toBe(true)
    expect(partial.laterMembersWait).toBe(true)
    expect(partial.showsTheWrappedCount).toBe(true)
  })

  it('settles in one pass for a small group', () => {
    const done = largeGroup({ members: 5, wrapped: 5 })
    expect(done.passes).toBe(1)
    expect(done.laterMembersWait).toBe(false)
  })
})

describe('groupShareUnderAHold', () => {
  it('allows wrap changes and defers a rotation', () => {
    const held = groupShareUnderAHold({ rotationRequested: true })
    expect(held.wrapChangesAllowed).toBe(true)
    expect(held.recordsTheHold).toBe(true)
    expect(held.rotationDeferred).toBe(true)
    expect(held.tellsThePlacerOnAnAddition).toBe(true)
    expect(held.tellsThePlacerOnARemoval).toBe(false)
  })

  it('does not defer anything when no rotation is asked for', () => {
    expect(groupShareUnderAHold({ rotationRequested: false }).rotationDeferred).toBe(false)
  })
})

describe('leftTheGroup', () => {
  it('removes the wrap after one pass and shows a leaving state before it', () => {
    const waiting = leftTheGroup({ queueRan: false })
    expect(waiting.queuesARemoval).toBe(true)
    expect(waiting.wrapRemoved).toBe(false)
    expect(waiting.showsTheMemberAsLeaving).toBe(true)
    expect(waiting.recordsTheReason).toBe(true)
    expect(waiting.aRejoiningMemberNeedsNewWraps).toBe(true)
    expect(leftTheGroup({ queueRan: true }).wrapRemoved).toBe(true)
  })
})

describe('groupKeyQuestion', () => {
  it('has no group key to export', () => {
    const answer = groupKeyQuestion()
    expect(answer.groupKeyExists).toBe(false)
    expect(answer.exportsGroupKeyMaterial).toBe(false)
    expect(answer.answerIsOneSentence).toBe(true)
    expect(answer.ownWrapShownAsPartOfTheAudience).toBe(true)
  })
})

describe('memberWithoutADevice', () => {
  it('has no wrap until a key is published and drops the entry after ninety days', () => {
    const waiting = memberWithoutADevice({ hasPublishedKey: false, daysSinceInvite: 1 })
    expect(waiting.hasAWrap).toBe(false)
    expect(waiting.queuesOnTheKeyAppearing).toBe(true)
    expect(waiting.readsPlainItems).toBe(true)
    expect(waiting.keepsTheQueueEntryForDays).toBe(GROUP_WAITING_DAYS)
    expect(waiting.dropsTheQueueEntry).toBe(false)
  })

  it('drops the queue entry at ninety days', () => {
    expect(
      memberWithoutADevice({ hasPublishedKey: false, daysSinceInvite: GROUP_WAITING_DAYS })
        .dropsTheQueueEntry,
    ).toBe(true)
    expect(memberWithoutADevice({ hasPublishedKey: true, daysSinceInvite: 1 }).hasAWrap).toBe(true)
  })
})

describe('failedWrap', () => {
  it('applies the others and reports after two retries', () => {
    const failed = failedWrap({ retries: 2 })
    expect(failed.recordedWithTheMemberAndACode).toBe(true)
    expect(failed.retriesBeforeReporting).toBe(2)
    expect(failed.othersInThePassAreApplied).toBe(true)
    expect(failed.theMemberSeesAnError).toBe(false)
    expect(failed.pointsAtABadPublishedKey).toBe(true)
    expect(failedWrap({ retries: 0 }).pointsAtABadPublishedKey).toBe(false)
  })
})
