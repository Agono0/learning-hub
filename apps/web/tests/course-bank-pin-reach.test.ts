/**
 * The bank a course reads, and who may see the whole view of it.
 *
 * Reading is open to any signed-in caller, because a learner may see which bank their exam comes
 * from. That covers the bank id and its title. It does not cover `ownerId` - another account - or
 * `reach`, the other courses reading the same bank, so a member who is neither course staff nor
 * enrolled in this course gets the two fields and nothing else.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-bankreach-')), 'b.db')

let B: typeof import('../src/server/handlers/curriculum/banks/route')
let PIN: typeof import('../src/server/handlers/curriculum/courses/[id]/bank/route')
let S: typeof import('@learning-hub/db')
let staff: TestOwner
let member: TestMember
let courseId = 0
let bankId = 0

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

beforeAll(async () => {
  S = await import('@learning-hub/db')
  const db = S.getDb()
  staff = await makeTestOwner()
  const track = db.insert(S.tracks).values({ title: 'Math' }).returning().all()[0]!
  courseId = db
    .insert(S.courses)
    .values({ trackId: track.id, title: 'Algebra' })
    .returning()
    .all()[0]!.id
  B = await import('../src/server/handlers/curriculum/banks/route')
  PIN = await import('../src/server/handlers/curriculum/courses/[id]/bank/route')
  const made = await B.POST(
    staff.request('http://x/api/curriculum/banks', {
      method: 'POST',
      json: { title: 'Algebra bank' },
    }),
  )
  bankId = ((await made.json()) as { bank: { id: number } }).bank.id
  const pinned = await PIN.POST(
    staff.request(`http://x/api/curriculum/courses/${courseId}/bank`, {
      method: 'POST',
      json: { bankId },
    }),
    ctx(courseId),
  )
  expect(pinned.status).toBe(200)
  // A viewer holds `content.read` and nothing else, which is the credential this route asks for.
  member = await makeTestMember({ role: 'viewer' })
})

const read = async (who: TestOwner) =>
  (await (
    await PIN.GET(who.request(`http://x/api/curriculum/courses/${courseId}/bank`), ctx(courseId))
  ).json()) as { ok: boolean; pin: Record<string, unknown> }

describe('the bank a course reads', () => {
  it('gives a member who is not enrolled the bank and its title, and not who owns it', async () => {
    const body = await read(member)
    expect(body.ok).toBe(true)
    expect(body.pin.bankId).toBe(bankId)
    expect(body.pin.title).toBe('Algebra bank')
    expect(body.pin).not.toHaveProperty('ownerId')
    expect(body.pin).not.toHaveProperty('reach')
  })

  it('gives an enrolled member the whole view', async () => {
    const db = S.getDb()
    db.insert(S.enrollments)
      .values({ courseId, userId: member.actorId, state: 'active', enrolledAt: Date.now() })
      .run()
    const body = await read(member)
    expect(body.pin.bankId).toBe(bankId)
    expect(body.pin).toHaveProperty('ownerId')
    expect(body.pin).toHaveProperty('reach')
    expect(body.pin).toHaveProperty('itemCount')
  })

  it('gives course staff the whole view without an enrolment', async () => {
    const body = await read(staff)
    expect(body.pin).toHaveProperty('ownerId')
    expect(body.pin).toHaveProperty('reach')
  })
})
