/**
 * PLN-236 rule 2: when someone deletes their account, every share they own is withdrawn and every
 * shared link returns not-found from the moment the deletion completes.
 *
 * The deletion registry can see `plan_shares` (it has `owner_id`) and deletes those rows. It cannot
 * see `plan_share_invites`, which names a share and a handle and never a person, so the invites are
 * the part the registry structurally cannot reach: an account deletes itself and the handle it
 * accepted an invite with still opens a friend's plan.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  acceptPlanInvite,
  courses,
  createPlanInvite,
  createPlanShare,
  getDb,
  lessons,
  planShareInvites,
  planShares,
  readSharedPlan,
  revokePlanAccessForDeletedAccount,
  studyPlans,
  tracks,
  units,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-delete-')), 'delete.db')

let owner: TestOwner
let planId = 0

beforeAll(async () => {
  const { initDb } = await import('@learning-hub/db')
  await initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner()
  const db = getDb()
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

const view = (token: string, signedInHandle: string | null = null) =>
  readSharedPlan({ token, signedInHandle, today: '2026-12-05', now: 1_800_000_000_000 })

describe('a deleted account and the plans it shared', () => {
  it('withdraws its shares with the owner_deleted reason, and the link stops resolving', () => {
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'link' })
    if (!made.ok) throw new Error(made.refusal)
    expect(view(made.token).found).toBe(true)

    const counts = revokePlanAccessForDeletedAccount({ actorId: owner.actorId })
    expect(counts.sharesWithdrawn).toBeGreaterThanOrEqual(1)

    const row = getDb().select().from(planShares).where(eq(planShares.id, made.share.id)).get()
    expect(row?.revokedAt).toBeTruthy()
    expect(row?.revokedReason).toBe('owner_deleted')
    expect(view(made.token).found).toBe(false)
  })

  it('voids the invites it sent, so an unaccepted link in someone’s inbox is dead too', () => {
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'invite' })
    if (!made.ok) throw new Error(made.refusal)
    const invited = createPlanInvite({
      shareId: made.share.id,
      actorId: owner.actorId,
      handle: 'pending@example.com',
      confirmedResolvedName: true,
    })
    if (!invited.ok) throw new Error(invited.refusal)

    revokePlanAccessForDeletedAccount({ actorId: owner.actorId })
    const row = getDb()
      .select()
      .from(planShareInvites)
      .where(eq(planShareInvites.id, invited.invite.id))
      .get()
    expect(row?.state).toBe('revoked')
  })

  it('voids an invite the account accepted on someone else’s share, which the registry cannot see', () => {
    // The share belongs to the owner; the person who accepted it is the one deleting their account.
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'invite' })
    if (!made.ok) throw new Error(made.refusal)
    const invited = createPlanInvite({
      shareId: made.share.id,
      actorId: owner.actorId,
      handle: 'friend@example.com',
      confirmedResolvedName: true,
    })
    if (!invited.ok) throw new Error(invited.refusal)
    const accepted = acceptPlanInvite({
      inviteId: invited.invite.id,
      signedInHandle: 'friend@example.com',
    })
    if (!accepted.ok) throw new Error(accepted.refusal)
    expect(view(made.token, 'friend@example.com').found).toBe(true)

    const counts = revokePlanAccessForDeletedAccount({
      actorId: 'actor_friend_gone',
      handle: 'Friend@Example.com',
    })
    expect(counts.invitesVoided).toBeGreaterThanOrEqual(1)
    expect(view(made.token, 'friend@example.com').found).toBe(false)
    // The owner's own share is untouched by the friend's deletion.
    const shareRow = getDb().select().from(planShares).where(eq(planShares.id, made.share.id)).get()
    expect(shareRow?.revokedAt).toBeNull()
  })

  it('is idempotent, so a retried run reports zero rather than revoking twice', () => {
    const first = revokePlanAccessForDeletedAccount({
      actorId: 'actor_nobody',
      handle: 'nobody@example.com',
    })
    const second = revokePlanAccessForDeletedAccount({
      actorId: 'actor_nobody',
      handle: 'nobody@example.com',
    })
    expect(first).toEqual({ sharesWithdrawn: 0, invitesVoided: 0 })
    expect(second).toEqual({ sharesWithdrawn: 0, invitesVoided: 0 })
  })
})
