/**
 * The two writes that move a schedule refuse a key: grading (`POST /api/review`) and undoing a
 * grade (`POST /api/review/undo`).
 *
 * A key's scopes bound what it can change. Both writes ask for `study.state`, and
 * `SCOPE_CAPABILITIES` maps no scope to that capability, so a key is refused whatever scopes it
 * carries: grading is a person's action, not a standing credential's. The owner's session carries
 * `*` and still grades and undoes, which is the other half of the same statement.
 *
 * Driven, not asserted: the card is real, the owner's grade is a real 200, and the undo posts back
 * the snapshot that grade returned. The key cases are the same requests with a `Bearer` in place of
 * the cookie, so what refuses them is the credential and not the request.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-review-undo-')), 'api.db')

// Mocked where `apps/web/src/lib/auth.ts` reads the lookup from. #4814 (5e81df2a2) moved that
// import off the `@learning-hub/db` index and onto this deep module, so a mock on the index
// intercepted nothing: the real `authenticateKey` ran, refused the test bearer as `key_refused`,
// and every keyed request answered 401 before any route code ran.
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return { ...real, principalLookup: () => restrictedPrincipalLookup(real.principalLookup()) }
})

const ORIGIN = 'http://localhost:3000'
const keyHeaders = restrictedBearerHeaders(ORIGIN)

type Mods = {
  grade: typeof import('@/server/handlers/review/route')
  undo: typeof import('@/server/handlers/review/undo/route')
  db: typeof import('@learning-hub/db')
}

let M: Mods
let owner: TestOwner
let cardId: number

/** What the undo posts back: exactly what the grade returned. */
interface Snapshot {
  preReview: Record<string, unknown>
  revlogId: number
}

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  M = {
    grade: await import('@/server/handlers/review/route'),
    undo: await import('@/server/handlers/review/undo/route'),
    db,
  }
  const [deck] = db.db.insert(db.decks).values({ name: 'Undo under a key' }).returning().all()
  const [card] = db.db
    .insert(db.cards)
    .values({
      deckId: deck!.id,
      content: { basic: { front: 'What bounds a key?', back: 'Its scopes' } },
      type: 'basic',
      due: new Date().toISOString(),
    })
    .returning()
    .all()
  cardId = card!.id
})

function gradeRequest(headers: Record<string, string>) {
  return new Request(new URL('/api/review', ORIGIN), {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ cardId, grade: 3, confidence: 1, timeMs: 1200 }),
  })
}

function undoRequest(headers: Record<string, string>, snapshot: Snapshot) {
  return new Request(new URL('/api/review/undo', ORIGIN), {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ cardId, ...snapshot }),
  })
}

/** Grade once as the owner, so the key cases post back a snapshot that a real grade produced. */
async function ownerGrades(): Promise<Snapshot> {
  const res = await M.grade.POST(
    owner.request('/api/review', {
      method: 'POST',
      json: { cardId, grade: 3, confidence: 1, timeMs: 1200 },
    }),
  )
  expect(res.status).toBe(200)
  const body = (await res.json()) as Snapshot
  expect(body.preReview).toBeTruthy()
  return { preReview: body.preReview, revlogId: body.revlogId }
}

describe('a key cannot move a schedule', () => {
  it('cannot grade a card', async () => {
    const res = await M.grade.POST(gradeRequest(keyHeaders))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('cannot undo a grade the owner made', async () => {
    const snapshot = await ownerGrades()
    const res = await M.undo.POST(undoRequest(keyHeaders, snapshot))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})

describe('the owner still can', () => {
  it('grades and then undoes, through the snapshot the grade returned', async () => {
    const snapshot = await ownerGrades()
    const res = await M.undo.POST(
      owner.request('/api/review/undo', {
        method: 'POST',
        json: { cardId, ...snapshot },
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true })
  })
})
