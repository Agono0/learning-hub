/**
 * Two members, one workspace: the review queue is per card row, not per seat.
 *
 * `src/lib/auth.ts` refuses any non-owner session with `403 not_owner` unless the route opts in
 * with `allowMember: true`. That default is why a member seat cannot study, and it is also the only
 * thing standing between a member and another member's cards: `cards` carries the FSRS state on the
 * row (`due`, `stability`, `difficulty`, `reps`, `lapses`, …) and `revlog` records no reviewer, so
 * two members of one workspace cannot review the same card without sharing one memory state.
 *
 * This file is the guard rail for the window between now and the seat schema, which is a project:
 * see `docs/design/member-seats.md`, where the five families that need per-seat state are
 * `cards`/`revlog`, `streaks`, `xp_events`, `mastery`, and `elo_events`/`league_elo_events`.
 *
 * Two tests, on purpose:
 *
 *   1. The characterisation test asserts what is true today - a member is refused. It is green
 *      now and turns red the moment anyone adds `allowMember` to a study route. Its failure
 *      message is the whole point: read it before changing the assertion.
 *   2. The target test is written with `it.fails`, so it is green while the behaviour it describes
 *      is broken and it fails for the right reason today. **When it flips to passing, `it.fails`
 *      goes red and that is a prompt, not a regression**: rename the test and drop `it.fails`.
 *      Deleting it instead throws away the only specification of what the seat work is for.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, cards, decks, getDb, issueMemberSession } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-seat-')), 'seat.db')

const ORIGIN = 'http://localhost:3000'
const MEMBER_A = 'actor-seat-a'
const MEMBER_B = 'actor-seat-b'

const CONVERSION_WARNING =
  'A member seat can now call GET /api/review. That is only safe once review state is per seat: ' +
  'cards carries due/stability/difficulty/reps/lapses on the row and revlog records no reviewer, ' +
  'so two members of one workspace would share one memory state and see each other\u2019s grades. ' +
  'The five families that need it are cards+revlog, streaks, xp_events, mastery and ' +
  'elo_events/league_elo_events - see docs/design/member-seats.md. If you are reading this at 2am: ' +
  'this assertion is the guard rail, not the bug. Update it only together with the seat work.'

let owner: TestOwner
let deckId: number
let cardIds: number[]
let workspaceId: string
let tokenA: string
let tokenB: string
let review: typeof import('@/server/handlers/review/route')

const member = (token: string, path: string, init: RequestInit & { json?: unknown } = {}) =>
  new Request(`${ORIGIN}/api/${path}`, {
    ...init,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(init.json === undefined ? {} : { 'content-type': 'application/json' }),
      ...(init.headers ?? {}),
    },
    body: init.json === undefined ? undefined : JSON.stringify(init.json),
  })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  review = await import('@/server/handlers/review/route')

  const workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    owner.request('/api/workspaces', { method: 'POST', json: { action: 'create', name: 'Shared' } }),
  )
  workspaceId = ((await created.json()) as { workspace: { id: string } }).workspace.id

  const db = getDb()
  deckId = db.insert(decks).values({ name: 'Shared deck' }).returning().all()[0]!.id
  cardIds = [0, 1, 2].map(
    (i) =>
      db
        .insert(cards)
        .values({
          deckId,
          type: 'basic',
          due: '2020-01-01T00:00:00.000Z',
          content: { basic: { front: `front ${i}`, back: `back ${i}` } } as never,
        })
        .returning()
        .all()[0]!.id,
  )

  addPageWorkspaceMember({ workspaceId, principalId: MEMBER_A, role: 'editor' })
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER_B, role: 'editor' })
  tokenA = issueMemberSession({ workspaceId, principalId: MEMBER_A }).token
  tokenB = issueMemberSession({ workspaceId, principalId: MEMBER_B }).token
})

const queueIds = async (res: Response) => {
  const body = (await res.json()) as { cards?: Array<{ id: number }> }
  return (body.cards ?? []).map((c) => c.id)
}

describe('member seat: the review queue is per card row, not per seat', () => {
  it('a member session is refused by GET /api/review today, and that refusal is the only thing keeping one member out of another member\u2019s cards', async () => {
    const res = await review.GET(member(tokenA, 'review?limit=20'))
    const body = (await res.json()) as { code?: string }
    expect(res.status, CONVERSION_WARNING).toBe(403)
    expect(body.code, CONVERSION_WARNING).toBe('not_owner')
  })

  it.fails(
    'a member seat gets its own queue: the owner grading a card does not move it for a member, and the owner\u2019s own counts do not move when a member grades',
    async () => {
      // The owner grades the first card. Today that writes `cards.due` for everyone.
      const graded = await review.POST(
        owner.request('/api/review', {
          method: 'POST',
          json: { cardId: cardIds[0], grade: 3, confidence: 1 },
        }),
      )
      expect(graded.status).toBe(200)

      const ownerQueue = await queueIds(await review.GET(owner.request('/api/review?limit=20')))
      expect(ownerQueue).not.toContain(cardIds[0])

      // Member A has never reviewed anything, so all three cards are still due for them.
      const memberRes = await review.GET(member(tokenA, 'review?limit=20'))
      expect(memberRes.status).toBe(200)
      const memberQueue = await queueIds(memberRes)
      expect(memberQueue, 'the card the owner graded is still new for this member').toContain(
        cardIds[0],
      )

      // The discriminating case: member A reviews a card, and it leaves A's queue without leaving
      // B's. Under one card row per deck it leaves both, which is the leak in its quiet form.
      const memberGraded = await review.POST(
        member(tokenA, 'review', { method: 'POST', json: { cardId: cardIds[1], grade: 3, confidence: 1 } }),
      )
      expect(memberGraded.status).toBe(200)

      const afterA = await queueIds(await review.GET(member(tokenA, 'review?limit=20')))
      expect(afterA, "the card member A reviewed is no longer due for A").not.toContain(cardIds[1])

      const afterB = await queueIds(await review.GET(member(tokenB, 'review?limit=20')))
      expect(afterB, "member A's grade moved member B's schedule").toContain(cardIds[1])

      // And the owner's own queue did not move when a member graded.
      const ownerAfter = await queueIds(await review.GET(owner.request('/api/review?limit=20')))
      expect(ownerAfter, "a member's grade moved the owner's schedule").toContain(cardIds[1])
    },
  )
})
