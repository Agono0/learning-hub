/**
 * PLN-236 through the real deletion run (spec 22.17 REL-1902 and REL-1905).
 *
 * The class this holds: a plan invite grants access through a row that lives on someone else's
 * share, and that row names a share and a handle and never a person. So the deletion registry, which
 * is built over personal key columns, can neither see it nor count it, and no delete scoped to the
 * account can reach it. Someone deletes their account and the handle they accepted a friend's invite
 * with still opens that friend's plan.
 *
 * Two properties are proved here and not in the core tests: the run reports the revocations in its
 * audit row, and a second pass reports zero because the sweep can run twice.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  courses,
  createPlanInvite,
  createPlanShare,
  deletionAuditFor,
  fileDeletionRequest,
  getOwnerActorId,
  initDb,
  issuePairing,
  lessons,
  ownerHandle,
  planShareInvites,
  planShares,
  readSharedPlan,
  redeemPairing,
  runDueDeletions,
  setDb,
  studyPlans,
  tracks,
  units,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
let actorId = ''
let planId = 0

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-deletion-share-')), 'd.db') })
  setDb(db)
  const issued = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
  const redeemed = redeemPairing(
    { secret: issued.secret, kind: 'browser', deviceLabel: 'test' },
    { db },
  )
  if (!redeemed.ok) throw new Error(redeemed.refusal)
  actorId = redeemed.actorId
  expect(getOwnerActorId({ db })).toBe(actorId)

  const trackId = db.insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  const courseId = db.insert(courses).values({ trackId, title: 'Biology' }).returning().all()[0]!.id
  const unitId = db.insert(units).values({ courseId, title: 'Cells' }).returning().all()[0]!.id
  db.insert(lessons).values({ unitId, title: 'Membranes' }).run()
  planId = db
    .insert(studyPlans)
    .values({
      weeklyMinutes: 300,
      restDay: 6,
      plan: {
        weeks: 4,
        weeklyMinutes: 300,
        restDay: 6,
        blocks: [{ day: 0, minutes: 60, courseId, label: 'Biology' }],
      } as never,
    })
    .returning()
    .all()[0]!.id
})

describe('a deletion run and the plans the account shared', () => {
  it('withdraws the shares, voids the invites, and records both in the audit row', () => {
    const made = createPlanShare({ planId, actorId, visibility: 'invite' })
    if (!made.ok) throw new Error(made.refusal)
    const invited = createPlanInvite({
      shareId: made.share.id,
      actorId,
      handle: 'friend@example.com',
      confirmedResolvedName: true,
    })
    if (!invited.ok) throw new Error(invited.refusal)

    // A share owned by someone else, with an invite the deleted account accepted. No delete scoped
    // to the deleted account can reach this row: it belongs to the other person's share.
    db.insert(planShares)
      .values({
        id: 'ps_other_person',
        planId,
        ownerId: 'actor_someone_else',
        tokenHash: 'hash_other_person',
        visibility: 'invite',
        groupId: null,
        mode: 'plan',
        includeExamDate: false,
        includeTargets: false,
        allowCopy: false,
        copyCount: 0,
        scopeChanges: [],
        createdAt: 1_700_000_000_000,
        revokedAt: null,
        revokedReason: null,
      })
      .run()
    db.insert(planShareInvites)
      .values({
        id: 'inv_other_person',
        shareId: 'ps_other_person',
        recipientHandle: ownerHandle({ db }),
        state: 'accepted',
        createdAt: 1_700_000_000_000,
        expiresAt: 2_000_000_000_000,
        acceptedAt: 1_700_000_100_000,
        acceptedBy: ownerHandle({ db }),
        modeOverride: null,
      })
      .run()

    const filed = fileDeletionRequest(
      {
        accountId: actorId,
        authenticated: true,
        scope: 'account',
        requestedAt: '2026-01-01T00:00:00.000Z',
      },
      { db },
    )
    if (!filed.ok) throw new Error(filed.reason)

    const summary = runDueDeletions({ now: '2026-06-01T00:00:00.000Z' }, { db })
    expect(summary.completed).toBe(1)
    expect(summary.failed).toBe(0)

    // The owner's own share is gone with the run, so the link resolves to nothing at all.
    expect(
      readSharedPlan({ token: made.token, signedInHandle: null, today: '2026-06-01' }).found,
    ).toBe(false)
    // The other person's share stays, and the invite the deleted account accepted is void.
    const otherShare = db
      .select()
      .from(planShares)
      .where(eq(planShares.id, 'ps_other_person'))
      .get()
    expect(otherShare?.revokedAt).toBeNull()
    const otherInvite = db
      .select()
      .from(planShareInvites)
      .where(eq(planShareInvites.id, 'inv_other_person'))
      .get()
    expect(otherInvite?.state).toBe('revoked')

    const audit = deletionAuditFor(actorId, { db })
    const counts = audit?.countsJson as Record<string, number>
    expect(counts.plan_shares_withdrawn).toBe(1)
    expect(counts.plan_share_invites_voided).toBe(2)
  })

  it('a second sweep finds nothing due and does not rewrite the audit row', () => {
    const before = deletionAuditFor(actorId, { db })
    const second = runDueDeletions({ now: '2026-06-02T00:00:00.000Z' }, { db })
    expect(second.completed).toBe(0)
    expect(second.failed).toBe(0)
    const after = deletionAuditFor(actorId, { db })
    expect(after?.id).toBe(before?.id)
    expect(after?.countsJson).toEqual(before?.countsJson)
  })
})
