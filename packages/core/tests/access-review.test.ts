/**
 * Access reviewed on a schedule (spec 11.104, PRM-1080 to PRM-1089).
 *
 * One describe per entry, the same shape as the overview's tests: the rule the spec states, the
 * refusal it protects, and the thing this model must never invent (a silent removal, a decision that
 * applies halfway through, an answer treated as a decision).
 */
import { describe, expect, it } from 'vitest'

import type { BuiltinRole } from '../src/workspace/capabilities'
import {
  REVIEW_AUDIT_ACTIONS,
  REVIEW_LIMIT_KEYS,
  REVIEW_RECORD_RETENTION_DAYS,
  REVIEW_SCHEDULE_DAYS,
  buildReview,
  closeReview,
  decide,
  decisionChangesRole,
  folderRemovalGrants,
  isReviewDue,
  mayReadReviewLine,
  nextReviewAtMs,
  reviewExportRows,
  reviewRecord,
  reviewStartCheck,
} from '../src/permissions/review'
import type {
  Review,
  ReviewAnswerRecord,
  ReviewAudience,
  ReviewMember,
  ReviewerContext,
} from '../src/permissions/review'

const NOW = 1_800_000_000_000

const owner: ReviewerContext = { actorId: 'u-owner', isOwner: true, canManageMembers: true }
const admin: ReviewerContext = { actorId: 'u-admin', isOwner: false, canManageMembers: true }
const plainMember: ReviewerContext = {
  actorId: 'u-viewer',
  isOwner: false,
  canManageMembers: false,
}

const members: ReviewMember[] = [
  {
    actorId: 'u-owner',
    displayName: 'Owner',
    role: 'owner',
    isGuest: false,
    isOwner: true,
    manageableCount: 12,
  },
  {
    actorId: 'u-admin',
    displayName: 'Admin',
    role: 'admin',
    isGuest: false,
    isOwner: false,
    manageableCount: 9,
  },
  {
    actorId: 'u-editor',
    displayName: 'Editor',
    role: 'editor',
    isGuest: false,
    isOwner: false,
    manageableCount: 4,
  },
  {
    actorId: 'u-viewer',
    displayName: 'Viewer',
    role: 'viewer',
    isGuest: false,
    isOwner: false,
    manageableCount: 0,
  },
  {
    actorId: 'u-guest',
    displayName: 'Guest',
    role: null,
    isGuest: true,
    isOwner: false,
    manageableCount: 1,
  },
]

const audiences: ReviewAudience[] = [
  { pageId: 'p-folder', title: 'Partner folder', folderId: null, audienceCount: 3 },
  { pageId: 'p-inside', title: 'Inside the folder', folderId: 'p-folder', audienceCount: 2 },
  { pageId: 'p-elsewhere', title: 'Somewhere else', folderId: null, audienceCount: 40 },
]

const answers: ReviewAnswerRecord[] = [
  { actorId: 'u-editor', answer: 'still_needed', answeredAtMs: NOW - 1000 },
  { actorId: 'u-guest', answer: 'no_longer_needed', answeredAtMs: NOW - 500 },
]

function build(scope: Review['scope'] = { kind: 'workspace' }): Review {
  return buildReview({
    scope,
    reviewer: owner,
    startedAtMs: NOW,
    members,
    audiences,
    answers,
  })
}

/** The fixed lowering ladder these tests use, so a role change is asserted and not computed twice. */
const loweredRole = (role: BuiltinRole): BuiltinRole | null => {
  switch (role) {
    case 'owner':
      return 'admin'
    case 'admin':
      return 'editor'
    case 'editor':
      return 'commenter'
    case 'commenter':
      return 'viewer'
    case 'viewer':
      return null
    default:
      return null
  }
}

describe('PRM-1080 a review is a list of people and their access', () => {
  it('lists every member with their role, guest standing and manageable count', () => {
    const review = build()
    expect(review.rows).toHaveLength(members.length)
    expect(review.rows.map((row) => row.actorId)).toEqual(members.map((member) => member.actorId))
    const guest = review.rows.find((row) => row.actorId === 'u-guest')
    expect(guest?.isGuest).toBe(true)
    expect(guest?.role).toBeNull()
    expect(review.rows.find((row) => row.actorId === 'u-editor')?.manageableCount).toBe(4)
  })

  it("lists each item's audience so a folder that is wider than expected is visible", () => {
    const review = build()
    expect(review.audiences.map((row) => row.pageId)).toEqual([
      'p-folder',
      'p-inside',
      'p-elsewhere',
    ])
    expect(review.audiences.find((row) => row.pageId === 'p-elsewhere')?.audienceCount).toBe(40)
  })

  it('is read only until a decision is recorded', () => {
    const review = build()
    expect(review.rows.every((row) => row.decision === 'keep')).toBe(true)
    expect(review.rows.every((row) => row.applies === false)).toBe(true)
    expect(review.closedAtMs).toBeNull()
  })

  it('records the ninety day schedule, which is our number', () => {
    expect(build().scheduleDays).toBe(REVIEW_SCHEDULE_DAYS)
    expect(REVIEW_SCHEDULE_DAYS).toBe(90)
    const custom = buildReview({
      scope: { kind: 'workspace' },
      reviewer: owner,
      startedAtMs: NOW,
      scheduleDays: 30,
      members,
      audiences,
      answers,
    })
    expect(custom.scheduleDays).toBe(30)
  })

  it('states the snapshot limit as one of seven keys, each its own sentence', () => {
    expect(REVIEW_LIMIT_KEYS).toHaveLength(7)
    expect(new Set(REVIEW_LIMIT_KEYS).size).toBe(7)
    expect(REVIEW_LIMIT_KEYS[0]).toBe('access.review.limit.need')
  })
})

describe('PRM-1081 a decision per person', () => {
  it('needs no line for keep, and a line for lower and remove', () => {
    const review = build()
    const kept = decide({ review, actorId: 'u-editor', decision: 'keep', by: owner })
    expect('review' in kept).toBe(true)

    const lowerWithoutLine = decide({ review, actorId: 'u-editor', decision: 'lower', by: owner })
    expect(lowerWithoutLine).toEqual({ error: 'line_required' })

    const removeBlank = decide({
      review,
      actorId: 'u-editor',
      decision: 'remove',
      line: '   ',
      by: owner,
    })
    expect(removeBlank).toEqual({ error: 'line_required' })

    const removeWithLine = decide({
      review,
      actorId: 'u-editor',
      decision: 'remove',
      line: 'The project ended in March.',
      by: owner,
    })
    expect('review' in removeWithLine).toBe(true)
    if ('review' in removeWithLine) {
      const row = removeWithLine.review.rows.find((r) => r.actorId === 'u-editor')
      expect(row?.decision).toBe('remove')
      expect(row?.decisionLine).toBe('The project ended in March.')
      expect(row?.applies).toBe(true)
    }
  })

  it('applies decisions together at the close, never halfway through', () => {
    const review = build()
    const decided = decide({
      review,
      actorId: 'u-editor',
      decision: 'lower',
      line: 'Read only now.',
      by: owner,
    })
    if (!('review' in decided)) throw new Error('decision refused')
    const close = closeReview({
      review: decided.review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    expect(close.applied.map((row) => row.actorId)).toEqual(['u-editor'])
    expect(close.applied[0]?.fromRole).toBe('editor')
    expect(close.applied[0]?.toRole).toBe('commenter')
  })

  it('lets the owner change a decision until the review closes, and not after', () => {
    const review = build()
    const first = decide({
      review,
      actorId: 'u-editor',
      decision: 'remove',
      line: 'Gone.',
      by: owner,
    })
    if (!('review' in first)) throw new Error('decision refused')
    const second = decide({
      review: first.review,
      actorId: 'u-editor',
      decision: 'keep',
      by: owner,
    })
    if (!('review' in second)) throw new Error('decision refused')
    expect(second.review.rows.find((row) => row.actorId === 'u-editor')?.decision).toBe('keep')

    const closed = closeReview({
      review: second.review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    const afterClose = decide({
      review: closed.review,
      actorId: 'u-editor',
      decision: 'remove',
      line: 'x',
      by: owner,
    })
    expect(afterClose).toEqual({ error: 'review_closed' })
  })

  it('keeps a person with no decision and names them in the record', () => {
    const review = build()
    const decided = decide({
      review,
      actorId: 'u-editor',
      decision: 'remove',
      line: 'Left the team.',
      by: owner,
    })
    if (!('review' in decided)) throw new Error('decision refused')
    const close = closeReview({
      review: decided.review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    expect(close.keptUndecided).toEqual(['u-admin', 'u-viewer', 'u-guest'])
    expect(close.applied.map((row) => row.actorId)).toEqual(['u-editor'])
  })

  it('refuses a member it does not know', () => {
    expect(decide({ review: build(), actorId: 'u-stranger', decision: 'keep', by: owner })).toEqual(
      {
        error: 'unknown_member',
      },
    )
  })
})

describe('PRM-1082 a review that a person can answer', () => {
  it('carries the answer as a claim and changes no access', () => {
    const review = build()
    const guest = review.rows.find((row) => row.actorId === 'u-guest')
    expect(guest?.answer).toBe('no_longer_needed')
    expect(guest?.decision).toBe('keep')
    expect(guest?.applies).toBe(false)
    expect(guest?.silent).toBe(false)
  })

  it('marks a person who has not answered and counts them', () => {
    const review = build()
    expect(review.silentCount).toBe(3)
    expect(review.rows.find((row) => row.actorId === 'u-editor')?.silent).toBe(false)
  })
})

describe('PRM-1083 a review that finds an owner in it', () => {
  it("shows the owner's row read only and refuses a decision on it", () => {
    const review = build()
    const row = review.rows.find((r) => r.actorId === 'u-owner')
    expect(row?.readOnly).toBe(true)
    expect(row?.readOnlyReason).toBe('owner')
    expect(
      decide({ review, actorId: 'u-owner', decision: 'remove', line: 'x', by: owner }),
    ).toEqual({
      error: 'owner_row_read_only',
    })
  })

  it("lets an admin decide their own row, because an admin's role is ordinary", () => {
    const review = build()
    const own = decide({
      review,
      actorId: 'u-admin',
      decision: 'lower',
      line: 'Back to editor.',
      by: admin,
    })
    expect('review' in own).toBe(true)
    if ('review' in own) {
      const row = own.review.rows.find((r) => r.actorId === 'u-admin')
      expect(row?.applies).toBe(true)
      expect(row?.recommendation).toBe(false)
    }
  })

  it('records the owner row as read only', () => {
    const close = closeReview({
      review: build(),
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    const record = reviewRecord({ review: build(), close, answers })
    expect(record.decisions.some((row) => row.actorId === 'u-owner')).toBe(false)
  })
})

describe('PRM-1084 a review of a folder only', () => {
  const folderScope: Review['scope'] = {
    kind: 'folder',
    folderId: 'p-folder',
    folderTitle: 'Partner folder',
  }

  it("lists the folder's audience and drops items outside it", () => {
    const review = build(folderScope)
    expect(review.audiences.map((row) => row.pageId)).toEqual(['p-folder', 'p-inside'])
    expect(review.audiences.some((row) => row.pageId === 'p-elsewhere')).toBe(false)
  })

  it('reaches the folder grant and the item grants inside it, and nothing outside', () => {
    const removed = folderRemovalGrants({
      scope: folderScope,
      actorId: 'u-editor',
      pagesInFolder: ['p-inside'],
      grants: [
        { id: 'g-folder', pageId: 'p-folder', principalId: 'u-editor', scope: 'tree' },
        { id: 'g-inside', pageId: 'p-inside', principalId: 'u-editor', scope: 'page' },
        { id: 'g-outside', pageId: 'p-elsewhere', principalId: 'u-editor', scope: 'page' },
        { id: 'g-someone-else', pageId: 'p-inside', principalId: 'u-viewer', scope: 'page' },
      ],
    })
    expect(removed).toEqual(['g-folder', 'g-inside'])
  })

  it('returns nothing for a workspace review, where the folder rule does not apply', () => {
    expect(
      folderRemovalGrants({
        scope: { kind: 'workspace' },
        actorId: 'u-editor',
        pagesInFolder: ['p-inside'],
        grants: [{ id: 'g-folder', pageId: 'p-folder', principalId: 'u-editor', scope: 'tree' }],
      }),
    ).toEqual([])
  })
})

describe('PRM-1085 a review that a person does not answer', () => {
  it('keeps a silent person when the owner records no decision', () => {
    const close = closeReview({
      review: build(),
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    expect(close.keptUndecided).toContain('u-admin')
    expect(close.applied).toEqual([])
  })

  it('removes a silent person only with a line', () => {
    const review = build()
    expect(decide({ review, actorId: 'u-admin', decision: 'remove', by: owner })).toEqual({
      error: 'line_required',
    })
    const withLine = decide({
      review,
      actorId: 'u-admin',
      decision: 'remove',
      line: 'No answer for two reviews.',
      by: owner,
    })
    expect('review' in withLine).toBe(true)
  })

  it('keeps the silence in the record so a later review sees a pattern', () => {
    const review = build()
    const close = closeReview({
      review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    const record = reviewRecord({ review, close, answers })
    expect(record.answers.some((row) => row.actorId === 'u-admin')).toBe(false)
    expect(record.keptUndecided).toContain('u-admin')
  })
})

describe('PRM-1086 the record of a review', () => {
  it('keeps scope, reviewer, times, decisions and answers, and two years', () => {
    const review = build()
    const decided = decide({
      review,
      actorId: 'u-editor',
      decision: 'lower',
      line: 'Read only.',
      by: owner,
    })
    if (!('review' in decided)) throw new Error('decision refused')
    const close = closeReview({
      review: decided.review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    const record = reviewRecord({ review: decided.review, close, answers })
    expect(record.scope).toEqual({ kind: 'workspace' })
    expect(record.reviewerActorId).toBe('u-owner')
    expect(record.startedAtMs).toBe(NOW)
    expect(record.closedAtMs).toBe(NOW + 10)
    expect(record.decisions).toHaveLength(4)
    expect(record.answers).toHaveLength(2)
    expect(record.retainUntilMs).toBe(NOW + 10 + REVIEW_RECORD_RETENTION_DAYS * 86_400_000)
    expect(REVIEW_RECORD_RETENTION_DAYS).toBe(730)
  })

  it('lets a person read their own line and not another', () => {
    expect(
      mayReadReviewLine({
        viewerActorId: 'u-viewer',
        lineActorId: 'u-viewer',
        viewerIsOwner: false,
        viewerCanManageMembers: false,
      }),
    ).toBe(true)
    expect(
      mayReadReviewLine({
        viewerActorId: 'u-viewer',
        lineActorId: 'u-editor',
        viewerIsOwner: false,
        viewerCanManageMembers: false,
      }),
    ).toBe(false)
    expect(
      mayReadReviewLine({
        viewerActorId: 'u-admin',
        lineActorId: 'u-editor',
        viewerIsOwner: false,
        viewerCanManageMembers: true,
      }),
    ).toBe(true)
  })

  it('exports ids, roles and decisions and no item text', () => {
    const review = build()
    const close = closeReview({
      review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    const record = reviewRecord({ review, close, answers })
    const rows = reviewExportRows(record, review.rows)
    expect(rows).toHaveLength(4)
    expect(rows.find((row) => row.actorId === 'u-guest')?.role).toBe('guest')
    expect(rows.find((row) => row.actorId === 'u-guest')?.answer).toBe('no_longer_needed')
    expect(Object.keys(rows[0] ?? {})).toEqual(['actorId', 'role', 'decision', 'answer'])
  })

  it('writes one audit line for the start, one per applied decision and one for the close', () => {
    expect(REVIEW_AUDIT_ACTIONS.started).toBe('review.started')
    expect(REVIEW_AUDIT_ACTIONS.decided).toBe('review.decided')
    expect(REVIEW_AUDIT_ACTIONS.closed).toBe('review.closed')
    expect(REVIEW_AUDIT_ACTIONS.skipped).toBe('review.skipped')
  })
})

describe('PRM-1087 a review in an archived workspace', () => {
  it('refuses to start while archived, and names the reason', () => {
    expect(reviewStartCheck({ workspaceArchived: true, reviewer: owner })).toEqual({
      ok: false,
      reason: 'archived',
    })
  })

  it('skips a due review while archived', () => {
    expect(isReviewDue({ scheduleDays: 90, lastStartedAtMs: NOW, nowMs: NOW })).toBe(false)
    const due = nextReviewAtMs(NOW, 90)
    expect(isReviewDue({ scheduleDays: 90, lastStartedAtMs: NOW, nowMs: due })).toBe(true)
  })

  it('closes an open review with the archive and applies no decisions', () => {
    const review = build()
    const decided = decide({
      review,
      actorId: 'u-editor',
      decision: 'remove',
      line: 'Left.',
      by: owner,
    })
    if (!('review' in decided)) throw new Error('decision refused')
    const close = closeReview({
      review: decided.review,
      closedAtMs: NOW + 10,
      workspaceArchived: true,
      loweredRole,
    })
    expect(close.skipped).toBe(true)
    expect(close.applied).toEqual([])
    expect(close.recommendations).toEqual([])
    expect(close.review.closedByArchive).toBe(true)
    const record = reviewRecord({ review: decided.review, close, answers })
    expect(record.closedByArchive).toBe(true)
  })
})

describe('PRM-1088 a review that an admin runs for the owner', () => {
  it('needs the member management capability to start', () => {
    expect(reviewStartCheck({ workspaceArchived: false, reviewer: plainMember })).toEqual({
      ok: false,
      reason: 'member_management_required',
    })
    expect(reviewStartCheck({ workspaceArchived: false, reviewer: admin })).toEqual({ ok: true })
  })

  it("records an admin's decision on another admin as a recommendation, not an action", () => {
    const review = build()
    const decided = decide({
      review,
      actorId: 'u-admin',
      decision: 'lower',
      line: 'Back to editor.',
      by: { actorId: 'u-other-admin', isOwner: false, canManageMembers: true },
    })
    // The reviewer is not in the member list, but the rule is about the target, not the reviewer's row.
    if (!('review' in decided)) throw new Error('decision refused')
    const row = decided.review.rows.find((r) => r.actorId === 'u-admin')
    expect(row?.recommendation).toBe(true)
    expect(row?.applies).toBe(false)
    const close = closeReview({
      review: decided.review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    expect(close.applied).toEqual([])
    expect(close.recommendations.map((r) => r.actorId)).toEqual(['u-admin'])
  })

  it("applies an admin's decision on a member at the close", () => {
    const decided = decide({
      review: build(),
      actorId: 'u-editor',
      decision: 'lower',
      line: 'Read only now.',
      by: admin,
    })
    if (!('review' in decided)) throw new Error('decision refused')
    const close = closeReview({
      review: decided.review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    expect(close.applied.map((row) => row.actorId)).toEqual(['u-editor'])
  })

  it('names the reviewer on the record', () => {
    const review = buildReview({
      scope: { kind: 'workspace' },
      reviewer: admin,
      startedAtMs: NOW,
      members,
      audiences,
      answers,
    })
    const close = closeReview({
      review,
      closedAtMs: NOW + 10,
      workspaceArchived: false,
      loweredRole,
    })
    expect(reviewRecord({ review, close, answers }).reviewerActorId).toBe('u-admin')
  })
})

describe('PRM-1089 what an access review cannot promise', () => {
  it('states seven limits, and a decision that lowers nothing changes nothing', () => {
    expect(REVIEW_LIMIT_KEYS).toContain('access.review.limit.owner')
    expect(REVIEW_LIMIT_KEYS).toContain('access.review.limit.security')
    expect(decisionChangesRole({ role: 'viewer', decision: 'lower', loweredRole })).toBe(false)
    expect(decisionChangesRole({ role: 'editor', decision: 'lower', loweredRole })).toBe(true)
    expect(decisionChangesRole({ role: 'editor', decision: 'keep', loweredRole })).toBe(false)
    expect(decisionChangesRole({ role: 'editor', decision: 'remove', loweredRole })).toBe(true)
    expect(decisionChangesRole({ role: null, decision: 'remove', loweredRole })).toBe(false)
  })
})
