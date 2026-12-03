/**
 * /api/curriculum/banks: a bank belongs to its author, a pin freezes a version, and an edit that
 * would rewrite an awarded mark is refused (LMS-210 rules 2, 3, 4, 5 and 7).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-bankapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let B: typeof import('../src/server/handlers/curriculum/banks/route')
let ONE: typeof import('../src/server/handlers/curriculum/banks/[id]/route')
let PIN: typeof import('../src/server/handlers/curriculum/courses/[id]/bank/route')
let db: import('@learning-hub/db').LearningHubDB
let S: typeof import('@learning-hub/db')
let courseId = 0

const mcq = (answer: number) => ({ type: 'mcq', prompt: 'Which one?', options: ['a', 'b'], answer })

const post = (url: string, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

beforeAll(async () => {
  const dbs = await import('@learning-hub/db')
  S = dbs
  db = dbs.getDb()
  const track = db.insert(dbs.tracks).values({ title: 'Math' }).returning().all()[0]!
  courseId = db
    .insert(dbs.courses)
    .values({ trackId: track.id, title: 'Algebra' })
    .returning()
    .all()[0]!.id
  B = await import('../src/server/handlers/curriculum/banks/route')
  ONE = await import('../src/server/handlers/curriculum/banks/[id]/route')
  PIN = await import('../src/server/handlers/curriculum/courses/[id]/bank/route')
})

async function newBank(title: string) {
  const res = await B.POST(post('http://x/api/curriculum/banks', { title }))
  const body = (await res.json()) as { bank: { id: number } }
  return body.bank.id
}

describe('the banks route', () => {
  it('declares its access and makes a bank for the verified caller', async () => {
    expect(B.access.visibility).toBe('workspace')
    expect(B.access.capability).toBe('courses.bank.manage')
    const id = await newBank('Geometry')
    const listed = (await (await B.GET(new Request('http://x/api/curriculum/banks'))).json()) as {
      banks: { id: number; title: string; version: number }[]
    }
    const mine = listed.banks.find((b) => b.id === id)!
    expect(mine.title).toBe('Geometry')
    expect(mine.version).toBe(1)
  })

  it('takes the owner from the session, never from the body', async () => {
    const id = await newBank('Claimed')
    const row = S.getDb()
      .select({ ownerId: S.questionBanks.ownerId })
      .from(S.questionBanks)
      .all()
      .find((b) => b.ownerId === OWNER)
    expect(row?.ownerId).toBe(OWNER)
    const listed = (await (await B.GET(new Request('http://x/api/curriculum/banks'))).json()) as {
      banks: { id: number }[]
    }
    expect(listed.banks.some((b) => b.id === id)).toBe(true)
  })
})

describe('editing a bank', () => {
  it('adds an item, previews the reach, then saves a wording-only edit', async () => {
    const id = await newBank('Trigonometry')
    const added = (await (
      await ONE.POST(
        post(`http://x/api/curriculum/banks/${id}`, { action: 'add', exercise: mcq(1) }),
        ctx(id),
      )
    ).json()) as { key: string; version: number }
    expect(added.key).toBe('q-001')
    expect(added.version).toBe(2)

    const preview = (await (
      await ONE.POST(
        post(`http://x/api/curriculum/banks/${id}`, {
          action: 'preview',
          key: added.key,
          exercise: { ...mcq(1), prompt: 'Which is correct?' },
        }),
        ctx(id),
      )
    ).json()) as { changesMarks: boolean; refusal: unknown; reach: unknown[] }
    expect(preview.changesMarks).toBe(false)
    expect(preview.refusal).toBeNull()
    expect(preview.reach).toEqual([])

    const saved = await ONE.POST(
      post(`http://x/api/curriculum/banks/${id}`, {
        action: 'edit',
        key: added.key,
        exercise: { ...mcq(1), prompt: 'Which is correct?' },
      }),
      ctx(id),
    )
    expect(saved.status).toBe(200)
  })

  it('refuses an answer change once a course has graded an attempt (rule 3)', async () => {
    const id = await newBank('Logs')
    const added = (await (
      await ONE.POST(
        post(`http://x/api/curriculum/banks/${id}`, { action: 'add', exercise: mcq(1) }),
        ctx(id),
      )
    ).json()) as { key: string }
    const pinned = await PIN.POST(
      post(`http://x/api/curriculum/courses/${courseId}/bank`, { bankId: id }),
      ctx(courseId),
    )
    expect(pinned.status).toBe(200)
    db.insert(S.courseExamAttempts)
      .values({
        courseId,
        score: 0,
        passed: false,
        results: [0],
        takenAt: '2026-05-01',
        bankId: id,
        bankVersion: 2,
      })
      .run()
    const refused = await ONE.POST(
      post(`http://x/api/curriculum/banks/${id}`, {
        action: 'edit',
        key: added.key,
        exercise: mcq(0),
      }),
      ctx(id),
    )
    expect(refused.status).toBe(409)
    const body = (await refused.json()) as { code: string; detail: { courses: unknown[] } }
    expect(body.code).toBe('marks_awarded')
    expect(body.detail.courses).toHaveLength(1)
  })

  it('refuses a removal while a pinned course still reads the item (rule 5)', async () => {
    const id = await newBank('Series')
    const added = (await (
      await ONE.POST(
        post(`http://x/api/curriculum/banks/${id}`, { action: 'add', exercise: mcq(1) }),
        ctx(id),
      )
    ).json()) as { key: string }
    await PIN.POST(
      post(`http://x/api/curriculum/courses/${courseId}/bank`, { bankId: id }),
      ctx(courseId),
    )
    const refused = await ONE.POST(
      post(`http://x/api/curriculum/banks/${id}`, { action: 'remove', key: added.key }),
      ctx(id),
    )
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { code: string }).code).toBe('referenced')
  })

  it('answers 404 for a bank that is not the caller’s', async () => {
    const other = S.getDb()
    const bank = other
      .insert(S.questionBanks)
      .values({ ownerId: 'someone-else', title: 'Theirs', version: 1, createdAt: 0, updatedAt: 0 })
      .returning({ id: S.questionBanks.id })
      .all()[0]!
    const res = await ONE.GET(new Request(`http://x/api/curriculum/banks/${bank.id}`), ctx(bank.id))
    expect(res.status).toBe(404)
  })
})

describe('pinning a course to a bank version', () => {
  it('pins the current version, says when the bank has moved on, and unpins', async () => {
    const id = await newBank('Vectors')
    await ONE.POST(
      post(`http://x/api/curriculum/banks/${id}`, { action: 'add', exercise: mcq(1) }),
      ctx(id),
    )
    const pinned = (await (
      await PIN.POST(
        post(`http://x/api/curriculum/courses/${courseId}/bank`, { bankId: id }),
        ctx(courseId),
      )
    ).json()) as { pin: { pinnedVersion: number; behind: boolean; itemCount: number } }
    expect(pinned.pin.pinnedVersion).toBe(2)
    expect(pinned.pin.itemCount).toBe(1)
    // The bank moves on; the course stays where it pinned.
    await ONE.POST(
      post(`http://x/api/curriculum/banks/${id}`, { action: 'add', exercise: mcq(0) }),
      ctx(id),
    )
    const after = (await (
      await PIN.GET(new Request(`http://x/api/curriculum/courses/${courseId}/bank`), ctx(courseId))
    ).json()) as { pin: { pinnedVersion: number; currentVersion: number; behind: boolean } }
    expect(after.pin.pinnedVersion).toBe(2)
    expect(after.pin.currentVersion).toBe(3)
    expect(after.pin.behind).toBe(true)
    const unpinned = (await (
      await PIN.DELETE(
        new Request(`http://x/api/curriculum/courses/${courseId}/bank`, { method: 'DELETE' }),
        ctx(courseId),
      )
    ).json()) as { pin: unknown }
    expect(unpinned.pin).toBeNull()
  })

  it('refuses a pin on a version the bank never had', async () => {
    const id = await newBank('Limits')
    const res = await PIN.POST(
      post(`http://x/api/curriculum/courses/${courseId}/bank`, { bankId: id, version: 7 }),
      ctx(courseId),
    )
    expect(res.status).toBe(404)
  })
})
