/**
 * PLN-233: sharing a plan into a group, and the membership that decides who sees it.
 *
 * The rule that matters is rule 5: membership is read on every request, so a member who is removed,
 * or who leaves, loses the view on their next request. There is nothing to revoke and nothing to
 * remember, which is exactly why it has to be checked every time: a share row that outlives the
 * membership is a link that keeps working after the group said no.
 *
 * Rule 3 is the other direction: the owner leaving the group does not silently delete the share.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { and, eq } from 'drizzle-orm'
import {
  courses,
  createPlanShare,
  getDb,
  groupPlanShares,
  guildMembers,
  guilds,
  leaveGuildChecked,
  lessons,
  ownerHandle,
  planShares,
  readSharedPlan,
  studyPlans,
  tracks,
  units,
  withdrawPlanShare,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-group-')), 'group.db')

let shareRoute: typeof import('@/server/handlers/share/plan/route')
let owner: TestOwner
let planId = 0
let guildId = 0
let otherGuildId = 0

const FRIEND = 'friend@example.com'
const STAYS = 'stays@example.com'

beforeAll(async () => {
  const { initDb } = await import('@learning-hub/db')
  await initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner()
  shareRoute = await import('@/server/handlers/share/plan/route')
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
  guildId = db.insert(guilds).values({ name: 'Study group', tag: 'SG' }).returning().all()[0]!.id
  otherGuildId = db.insert(guilds).values({ name: 'Other', tag: 'OT' }).returning().all()[0]!.id
  // The owner is in the first group under the handle this install answers to, and so is a friend.
  db.insert(guildMembers)
    .values({ guildId, alias: ownerHandle({ db }) })
    .run()
  db.insert(guildMembers).values({ guildId, alias: FRIEND }).run()
  db.insert(guildMembers).values({ guildId: otherGuildId, alias: 'someone@example.com' }).run()
})

const view = (token: string, signedInHandle: string | null) =>
  readSharedPlan({ token, signedInHandle, today: '2026-12-05', now: 1_800_000_000_000 })

describe('a plan shared into a group', () => {
  it('can only be created by a member, and the group id is stored on the share', async () => {
    const refused = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      groupId: otherGuildId,
    })
    expect(refused.ok).toBe(false)
    if (!refused.ok) expect(refused.refusal).toBe('not-group-member')

    const res = await shareRoute.POST(
      owner.request('/api/share/plan', {
        method: 'POST',
        json: { planId, visibility: 'link', groupId: otherGuildId },
      }),
    )
    expect(res.status).toBe(403)
    expect((await res.json()).code).toBe('not_group_member')

    const made = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      groupId: guildId,
    })
    if (!made.ok) throw new Error(made.refusal)
    expect(made.share.groupId).toBe(String(guildId))
    const row = getDb().select().from(planShares).where(eq(planShares.id, made.share.id)).get()
    expect(row?.groupId).toBe(String(guildId))
  })

  it('is visible to a member and to nobody else, with no link to pass around', () => {
    const made = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      groupId: guildId,
    })
    if (!made.ok) throw new Error(made.refusal)
    expect(view(made.token, FRIEND).found).toBe(true)
    expect(view(made.token, 'stranger@example.com').found).toBe(false)
    expect(view(made.token, null).found).toBe(false)
  })

  it('ends for a removed member on their next request, with nothing to revoke', () => {
    const made = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      groupId: guildId,
    })
    if (!made.ok) throw new Error(made.refusal)
    expect(view(made.token, FRIEND).found).toBe(true)

    getDb()
      .delete(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, FRIEND)))
      .run()

    const row = getDb().select().from(planShares).where(eq(planShares.id, made.share.id)).get()
    expect(row?.revokedAt).toBeNull()
    expect(view(made.token, FRIEND).found).toBe(false)
  })

  it('stays live when the owner leaves the group, and the owner cannot re-share into it', () => {
    const made = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      groupId: guildId,
    })
    if (!made.ok) throw new Error(made.refusal)

    const handle = ownerHandle({ db: getDb() })
    getDb()
      .delete(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, handle)))
      .run()

    const row = getDb().select().from(planShares).where(eq(planShares.id, made.share.id)).get()
    expect(row?.revokedAt).toBeNull()
    const again = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      groupId: guildId,
    })
    expect(again.ok).toBe(false)
    if (!again.ok) expect(again.refusal).toBe('not-group-member')
  })

  it('lists the group plans only for a current member', () => {
    expect(groupPlanShares({ guildId, handle: FRIEND }).ok).toBe(false)
    expect(groupPlanShares({ guildId, handle: ownerHandle({ db: getDb() }) }).ok).toBe(false)
    expect(groupPlanShares({ guildId: otherGuildId, handle: 'someone@example.com' }).ok).toBe(true)
  })

  it('tells a leaver which of their group shares are still live, and the withdrawal ends the link', () => {
    const db = getDb()
    const leavingGuild = db
      .insert(guilds)
      .values({ name: 'Leaving group', tag: 'LV' })
      .returning()
      .all()[0]!.id
    const handle = ownerHandle({ db })
    db.insert(guildMembers).values({ guildId: leavingGuild, alias: handle, role: 'member' }).run()
    db.insert(guildMembers).values({ guildId: leavingGuild, alias: STAYS, role: 'leader' }).run()
    const made = createPlanShare({
      planId,
      actorId: owner.actorId,
      visibility: 'link',
      groupId: leavingGuild,
    })
    if (!made.ok) throw new Error(made.refusal)

    // PLN-233 rule 3: leaving does not delete the share, and the leaver is told it is still live.
    expect(leaveGuildChecked(handle, undefined, db)).toEqual({
      ok: true,
      liveGroupShares: [{ shareId: made.share.id, guildId: leavingGuild, planId: String(planId) }],
    })

    // Still open to the members who stayed, which is what the offer to withdraw is about.
    expect(view(made.token, STAYS).found).toBe(true)

    // The withdrawal the leaving screen offers is the existing one, and it ends the link.
    const withdrawn = withdrawPlanShare({ shareId: made.share.id, actorId: owner.actorId })
    expect(withdrawn.ok).toBe(true)
    expect(view(made.token, STAYS).found).toBe(false)
  })
})
