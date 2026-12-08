/**
 * GET /api/curriculum/skills/weakness-history answers a member session, and only for its own rows.
 *
 * The route asked for `content.read` without `allowMember`, so a member session was refused as an
 * owner-only route before the capability was read at all (#5163). There is no course in this request:
 * the rows are keyed on `principal.actorId`, so the door is the whole change and the isolation is
 * proved here rather than assumed - the other owner's snapshot must not come back.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { recordSnapshot } from '@learning-hub/db/repos/weakness-snapshots'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-weak-hist-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const counts = (totalCards: number) => ({
  totalCards,
  leechCount: 1,
  overconfidentCards: 0,
  leechThreshold: 5,
})

let owner: TestOwner
let member: TestMember

const history = (who: TestOwner) =>
  who.request('/api/curriculum/skills/weakness-history?limit=30')

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  member = await makeTestMember({ origin: ORIGIN })
  recordSnapshot(member.actorId, counts(3))
  recordSnapshot('u-somebody-else', counts(99))
})

describe('GET /api/curriculum/skills/weakness-history', () => {
  it('answers a member session with its own snapshots', async () => {
    const H = await import('@/server/handlers/curriculum/skills/weakness-history/route')
    const res = await H.GET(history(member))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { snapshots: { totalCards: number }[] }
    expect(body.snapshots.map((s) => s.totalCards)).toEqual([3])
  })

  it('answers the owner with the owner snapshots', async () => {
    recordSnapshot(owner.actorId, counts(7))
    const H = await import('@/server/handlers/curriculum/skills/weakness-history/route')
    const res = await H.GET(history(owner))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { snapshots: { totalCards: number }[] }
    expect(body.snapshots.map((s) => s.totalCards)).toEqual([7])
  })
})
