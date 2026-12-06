/**
 * PLN-231 rule 3 and 5: an invite expires, and the expiry is decided on every request rather than
 * written into a state column once.
 *
 * `effectiveState` turns a pending invite into `expired` by comparing its own `expiresAt` with the
 * clock, which is what makes an invite that outlived its window stop working without a job running.
 * Nothing tested that on the read path: the core tests cover the function, and the route tests never
 * walked a token past its expiry.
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
  readSharedPlan,
  studyPlans,
  tracks,
  units,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-invite-expiry-')), 'expiry.db')

let owner: TestOwner
let planId = 0
const HANDLE = 'invited@example.com'
const T0 = 1_800_000_000_000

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

const view = (token: string, now: number) =>
  readSharedPlan({ token, signedInHandle: HANDLE, today: '2026-12-05', now })

describe('an invite and its expiry', () => {
  it('opens inside the window, stops for a pending invite, and keeps working once accepted', () => {
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'invite', now: T0 })
    if (!made.ok) throw new Error(made.refusal)
    const invited = createPlanInvite({
      shareId: made.share.id,
      actorId: owner.actorId,
      handle: HANDLE,
      confirmedResolvedName: true,
      now: T0,
    })
    if (!invited.ok) throw new Error(invited.refusal)
    // Not accepted yet: the link does not open, inside the window or after it.
    expect(view(made.token, T0 + 2000).found).toBe(false)

    const accepted = acceptPlanInvite({
      inviteId: invited.invite.id,
      signedInHandle: HANDLE,
      now: T0 + 3000,
    })
    expect(accepted.ok).toBe(true)
    expect(view(made.token, T0 + 4000).found).toBe(true)

    // The window is the window for *accepting*. An invite accepted inside it keeps the access it
    // granted; the owner ends that with a re-scope or a revoke, not by the clock.
    expect(view(made.token, invited.invite.expiresAt + 86_400_000).found).toBe(true)
  })

  it('refuses acceptance once the window has passed, and says so in the core’s own word', () => {
    const made = createPlanShare({ planId, actorId: owner.actorId, visibility: 'invite', now: T0 })
    if (!made.ok) throw new Error(made.refusal)
    const invited = createPlanInvite({
      shareId: made.share.id,
      actorId: owner.actorId,
      handle: HANDLE,
      confirmedResolvedName: true,
      now: T0,
    })
    if (!invited.ok) throw new Error(invited.refusal)
    const late = acceptPlanInvite({
      inviteId: invited.invite.id,
      signedInHandle: HANDLE,
      now: invited.invite.expiresAt + 86_400_000,
    })
    expect(late.ok).toBe(false)
    if (!late.ok) expect(late.refusal).toBe('not-pending')
    // The row still reads pending: the state is decided by the clock, not stamped by a job.
    const row = getDb()
      .select()
      .from(planShareInvites)
      .where(eq(planShareInvites.id, invited.invite.id))
      .get()
    expect(row?.state).toBe('pending')
  })
})
