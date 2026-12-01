/**
 * Turning in a shared page (spec 09 COL-1080 to COL-1085): the freeze, the deadline, the group
 * list, withdraw and reopen, the size bounds and who may read a submission.
 */
import { describe, expect, it } from 'vitest'
import {
  CLOSED_CODE,
  MAX_CONTENT_DEPTH,
  MAX_CONTENT_NODES,
  SUBMISSION_TOO_LARGE,
  attachmentRefs,
  canReadSubmission,
  canReopen,
  canWithdraw,
  countingSubmissions,
  deadlineState,
  dueLabel,
  freezeCopy,
  groupMembersAtTurnIn,
  isAfterInUtc,
  listsLaterMember,
  measureContent,
  missingAttachments,
  pageKeepsEditingAfterTurnIn,
  reopenKeepsHistory,
  reopenedTime,
  retentionDeletesWithClass,
  shareAsExample,
  splitCredit,
  submissionSizeProblem,
  teacherSees,
  teacherViewsHiddenFromMember,
  totalBytes,
  turnInProblem,
  turnInTime,
  utcStamp,
  visibleToTeacher,
} from '../src/assignments/index'

const now = 1_700_000_000_000

describe('a turn in', () => {
  it('freezes the copy at the server time, and the member keeps editing the page', () => {
    const copy = freezeCopy({
      pageId: 'p1',
      versionId: 'v-7',
      title: 'Essay',
      markdown: '# Hi',
      nowMs: now,
    })
    expect(copy).toEqual({
      pageId: 'p1',
      versionId: 'v-7',
      title: 'Essay',
      markdown: '# Hi',
      frozenAtMs: now,
    })
    expect(turnInTime(now)).toBe(now)
    expect(pageKeepsEditingAfterTurnIn()).toBe(true)
  })

  it('shows the teacher the frozen copy, not the live page', () => {
    const copy = freezeCopy({
      pageId: 'p1',
      versionId: 'v-7',
      title: 'Essay',
      markdown: 'old',
      nowMs: now,
    })
    expect(teacherSees(copy)).toEqual(copy)
  })

  it('turns in once per assignment until the teacher reopens', () => {
    expect(turnInProblem({ alreadyTurnedIn: false, reopened: false, closed: false })).toBeNull()
    expect(turnInProblem({ alreadyTurnedIn: true, reopened: false, closed: false })).toBe(
      'turn_in.exists',
    )
    expect(turnInProblem({ alreadyTurnedIn: true, reopened: true, closed: false })).toBeNull()
    expect(turnInProblem({ alreadyTurnedIn: false, reopened: false, closed: true })).toBe(
      'assignment_closed',
    )
  })
})

describe('a deadline', () => {
  it('marks late instead of refusing, and refuses past the hard close', () => {
    expect(deadlineState({ dueAtMs: now + 1, closesAtMs: null, nowMs: now })).toBe('open')
    expect(deadlineState({ dueAtMs: now - 1, closesAtMs: null, nowMs: now })).toBe('late')
    expect(deadlineState({ dueAtMs: now - 1, closesAtMs: now - 2, nowMs: now })).toBe('closed')
    expect(CLOSED_CODE).toBe('assignment_closed')
  })

  it('compares absolute instants, so a device clock cannot move the deadline', () => {
    expect(isAfterInUtc(now + 1, now)).toBe(true)
    expect(isAfterInUtc(now, now)).toBe(false)
    expect(utcStamp(now)).toBe('2023-11-14T22:13:20Z')
  })

  it('writes the due label with its zone named', () => {
    expect(dueLabel(null, null)).toBeNull()
    expect(dueLabel(now, 'Africa/Cairo')).toBe('2023-11-14T22:13:20Z Africa/Cairo')
    expect(dueLabel(now, null)).toBe('2023-11-14T22:13:20Z UTC')
  })

  it('gives a reopened submission a new time', () => {
    expect(reopenedTime(now + 5)).toBe(now + 5)
  })
})

describe('a group turn in', () => {
  it('lists the members on the page at that moment and not a later one', () => {
    const turnIn = groupMembersAtTurnIn(['ann', 'bob', 'ann'], now)
    expect(turnIn.memberIds).toEqual(['ann', 'bob'])
    expect(listsLaterMember(turnIn, now + 1)).toBe(false)
    expect(listsLaterMember(turnIn, now)).toBe(true)
  })

  it('counts once however many members turned in', () => {
    expect(countingSubmissions(['turned_in', 'turned_in', 'withdrawn'])).toBe(1)
    expect(countingSubmissions(['withdrawn'])).toBe(0)
  })

  it('splits the credit by hand over the group members only', () => {
    const split = splitCredit({ memberIds: ['ann', 'bob'], weights: { ann: 1, bob: 3 } })
    expect(split).toEqual({
      ok: true,
      shares: [
        { memberId: 'ann', share: 0.25 },
        { memberId: 'bob', share: 0.75 },
      ],
    })
    expect(splitCredit({ memberIds: ['ann'], weights: { bob: 1 } })).toEqual({
      ok: false,
      problem: 'split.members',
    })
    expect(splitCredit({ memberIds: ['ann'], weights: { ann: 0 } })).toEqual({
      ok: false,
      problem: 'split.weights',
    })
  })
})

describe('withdraw and reopen', () => {
  const submitted = { state: 'turned_in' as const, openedAtMs: null, withdrawnAtMs: null }

  it('lets a member withdraw until the teacher opens it', () => {
    expect(canWithdraw(submitted)).toBe(true)
    expect(canWithdraw({ ...submitted, openedAtMs: now })).toBe(false)
    expect(canWithdraw({ ...submitted, state: 'withdrawn' })).toBe(false)
  })

  it('keeps the old copy and hides a withdrawn page from the teacher', () => {
    expect(canReopen()).toBe(true)
    expect(reopenKeepsHistory()).toEqual({ keepsCopy: true })
    expect(visibleToTeacher(submitted)).toBe(true)
    expect(visibleToTeacher({ ...submitted, state: 'withdrawn' })).toBe(false)
  })
})

describe('the size of a frozen copy', () => {
  it('measures nodes and depth the way a share version does', () => {
    expect(measureContent({ a: 1, b: [1, 2, { c: 3 }] })).toEqual({ nodes: 7, depth: 4 })
  })

  it('names the limit that failed', () => {
    expect(submissionSizeProblem({ nodes: MAX_CONTENT_NODES, depth: MAX_CONTENT_DEPTH })).toBeNull()
    expect(submissionSizeProblem({ nodes: MAX_CONTENT_NODES + 1, depth: 1 })).toEqual({
      code: SUBMISSION_TOO_LARGE,
      limit: 'nodes',
    })
    expect(submissionSizeProblem({ nodes: 1, depth: MAX_CONTENT_DEPTH + 1 })).toEqual({
      code: SUBMISSION_TOO_LARGE,
      limit: 'depth',
    })
  })

  it('includes attachments by reference and marks a missing one', () => {
    const refs = attachmentRefs([
      { id: 'a1', name: 'draft.pdf', bytes: 2_048 },
      { name: 'photo.png', bytes: 1_024 },
    ])
    expect(refs).toEqual([
      { id: 'a1', name: 'draft.pdf', bytes: 2_048 },
      { id: 'attachment-2', name: 'photo.png', bytes: 1_024 },
    ])
    expect(missingAttachments(refs, ['a1'])).toEqual([
      { id: 'attachment-2', name: 'photo.png', bytes: 1_024 },
    ])
    expect(totalBytes(refs)).toBe(3_072)
  })
})

describe('who reads a submission', () => {
  const audience = { memberIds: ['ann', 'bob'], teacherIds: ['teacher'] }

  it('lets the members and the teacher read it, and no other student', () => {
    expect(canReadSubmission({ actorId: 'ann', audience })).toBe(true)
    expect(canReadSubmission({ actorId: 'teacher', audience })).toBe(true)
    expect(canReadSubmission({ actorId: 'cat', audience })).toBe(false)
  })

  it('shares as an example only with the member yes, and hides teacher views', () => {
    expect(shareAsExample({ memberConsent: true })).toEqual({ ok: true })
    expect(shareAsExample({ memberConsent: false })).toEqual({
      ok: false,
      problem: 'submission.consent',
    })
    expect(teacherViewsHiddenFromMember()).toBe(true)
    expect(retentionDeletesWithClass()).toEqual({ deletesWithClass: true })
  })
})
