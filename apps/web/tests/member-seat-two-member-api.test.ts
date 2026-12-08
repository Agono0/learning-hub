/**
 * Two members, one workspace: the review queue is per seat.
 *
 * This file was the guard rail for the window before the seat schema, and it has flipped. It used to
 * assert two things: that a member session was refused by `GET /api/review` (true, because
 * `src/lib/auth.ts` refuses a non-owner session unless the route opts in), and, as an `it.fails`,
 * that a member would get their own queue once they were not. Both are now the same test, and it is
 * green because `cards` is no longer the only place a schedule lives: `card_learner_state` holds one
 * row per `(card, learner)` (#8028), the review write moves it for the seat that graded (#8028), and
 * the queue, the due count, the hypercorrection signal and card history read it (#8047).
 *
 * The route change that admitted the member is the option and the capability together: `allowMember`
 * alone would have been refused `capability_missing` on the next line, which reads as done and is
 * not. `editor` holds `study.state` for that reason.
 *
 * What is still per-install is what this file does not cover, and the seat work for it is a project:
 * see `docs/design/member-seats.md`, where the remaining families are `streaks`, `xp_events`,
 * `mastery`, and `elo_events`/`league_elo_events`.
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
  it('a member seat reaches GET /api/review and gets its own queue, not the workspace\u2019s', async () => {
    const res = await review.GET(member(tokenA, 'review?limit=20'))
    expect(res.status, await res.clone().text()).toBe(200)
    const body = (await res.json()) as { code?: string; cards?: unknown[] }
    expect(body.code).toBeUndefined()
    expect(Array.isArray(body.cards)).toBe(true)
  })

  it(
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
