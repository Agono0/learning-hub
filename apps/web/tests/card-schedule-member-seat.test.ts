/**
 * Two members, one workspace: the card schedule actions act on the caller's own row (#6794).
 *
 * `/api/cards/:id/forget`, `/set-due` and `/schedule-undo` all plan over one card's ten scheduling
 * columns and write them back. Those columns are the install's, so on a workspace with more than one
 * seat a member's action on them would move every other seat's queue - the shared schedule the
 * per-seat row exists to remove, in the write direction. These tests hold the three actions to the
 * rule the grade path and the queue already follow: the plan is made over the caller's own schedule,
 * the write lands in the caller's own row, and the card's columns move only for the install's own
 * seat.
 *
 * The first test is the discriminating one. A member who has never graded a card has no schedule of
 * their own for it, so there is nothing to forget and no due date of theirs to replace. Reading the
 * card's columns as their schedule would answer the forget with the owner's nine reviews as `lost`
 * and reset a row that is not theirs.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { and, eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  cardLearnerState,
  cards,
  decks,
  getDb,
  issueMemberSession,
} from '@learning-hub/db'
import { makeTestOwner, ownerActorId, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-schedule-seat-')), 'seat.db')

const ORIGIN = 'http://localhost:3000'
const MEMBER_A = 'actor-schedule-a'
const MEMBER_B = 'actor-schedule-b'
const VIEWER = 'actor-schedule-viewer'
const MATURE_DUE = '2099-01-09T09:00:00.000Z'

let owner: TestOwner
let workspaceId: string
let sharedDeckId: number
let ownDeckId: number
let tokenA: string
let tokenB: string
let viewerToken: string
let forget: typeof import('@/server/handlers/cards/[id]/forget/route')
let setDue: typeof import('@/server/handlers/cards/[id]/set-due/route')
let undo: typeof import('@/server/handlers/cards/[id]/schedule-undo/route')

const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })

const member = (token: string, path: string, json: unknown) =>
  new Request(`${ORIGIN}/api/${path}`, {
    method: 'POST',
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
    },
    body: JSON.stringify(json),
  })

/** A card with a real history on the install's columns: nine reviews and a mature memory state. */
function seedCard(deckId = sharedDeckId): number {
  return getDb()
    .insert(cards)
    .values({
      deckId,
      type: 'basic',
      content: { basic: { front: 'capital of Egypt', back: 'Cairo' } } as never,
      due: MATURE_DUE,
      stability: 18.46,
      difficulty: 5.2,
      elapsedDays: 12,
      scheduledDays: 18,
      reps: 9,
      lapses: 2,
      state: 2,
      lastReview: '2026-11-21T09:00:00.000Z',
      learningStep: 0,
    })
    .returning()
    .all()[0]!.id
}

/** The same schedule, held by one seat: what a grade through the review route leaves behind. */
function seedSeatRow(cardId: number, learnerId: string, due = MATURE_DUE): void {
  getDb()
    .insert(cardLearnerState)
    .values({
      cardId,
      learnerId,
      due,
      stability: 18.46,
      difficulty: 5.2,
      elapsedDays: 12,
      scheduledDays: 18,
      reps: 9,
      lapses: 2,
      state: 2,
      lastReview: '2026-11-21T09:00:00.000Z',
      learningStep: 0,
    })
    .run()
}

const cardRow = (id: number) =>
  getDb().select().from(cards).where(eq(cards.id, id)).all()[0]!
const seatRow = (id: number, learnerId: string) =>
  getDb()
    .select()
    .from(cardLearnerState)
    .where(and(eq(cardLearnerState.cardId, id), eq(cardLearnerState.learnerId, learnerId)))
    .all()[0] ?? null
const codeOf = async (res: Response) => ((await res.json()) as { code?: string }).code

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  forget = await import('@/server/handlers/cards/[id]/forget/route')
  setDue = await import('@/server/handlers/cards/[id]/set-due/route')
  undo = await import('@/server/handlers/cards/[id]/schedule-undo/route')

  const workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    owner.request('/api/workspaces', {
      method: 'POST',
      json: { action: 'create', name: 'Shared study' },
    }),
  )
  workspaceId = ((await created.json()) as { workspace: { id: string } }).workspace.id

  const db = getDb()
  sharedDeckId = db
    .insert(decks)
    .values({ name: 'Shared deck', workspaceId })
    .returning()
    .all()[0]!.id
  // The install's own deck, which is what an owner session can reach: `requireCardReachable` treats
  // content with no workspace as the install's, not a workspace member's.
  ownDeckId = db.insert(decks).values({ name: 'Own deck' }).returning().all()[0]!.id

  addPageWorkspaceMember({ workspaceId, principalId: MEMBER_A, role: 'editor' })
  addPageWorkspaceMember({ workspaceId, principalId: MEMBER_B, role: 'editor' })
  addPageWorkspaceMember({ workspaceId, principalId: VIEWER, role: 'viewer' })
  tokenA = issueMemberSession({ workspaceId, principalId: MEMBER_A }).token
  tokenB = issueMemberSession({ workspaceId, principalId: MEMBER_B }).token
  viewerToken = issueMemberSession({ workspaceId, principalId: VIEWER }).token
})

describe('member seat: the schedule actions write the caller\u2019s own row', () => {
  it('a member who has never graded a card has nothing to forget and no due date of their own', async () => {
    const id = seedCard()

    const forgotten = await forget.POST(
      member(tokenA, `cards/${id}/forget`, { confirm: true }),
      ctx(id),
    )
    expect(forgotten.status, await forgotten.clone().text()).toBe(422)
    expect(await codeOf(forgotten)).toBe('nothing_to_forget')

    const moved = await setDue.POST(
      member(tokenA, `cards/${id}/set-due`, { day: '2099-03-01', offsetMinutes: 0, confirm: true }),
      ctx(id),
    )
    expect(moved.status, await moved.clone().text()).toBe(422)
    expect(await codeOf(moved)).toBe('card_is_new')

    // Nothing was written anywhere: the install's schedule and the seat's row are both as they were.
    expect(cardRow(id).reps).toBe(9)
    expect(seatRow(id, MEMBER_A)).toBeNull()
  })

  it('a member\u2019s forget resets their own row and leaves the install\u2019s schedule alone', async () => {
    const id = seedCard()
    seedSeatRow(id, MEMBER_A)

    const res = await forget.POST(member(tokenA, `cards/${id}/forget`, { confirm: true }), ctx(id))
    expect(res.status, await res.clone().text()).toBe(200)
    const body = (await res.json()) as { ran: boolean; lost: { reps: number } }
    expect(body.ran).toBe(true)
    // What the confirm names as discarded is the member's own history, not the install's.
    expect(body.lost.reps).toBe(9)

    const mine = seatRow(id, MEMBER_A)!
    expect(mine.state).toBe(0)
    expect(mine.reps).toBe(0)
    expect(mine.lapses).toBe(0)
    expect(mine.stability).toBe(0)
    expect(mine.lastReview).toBeNull()

    const install = cardRow(id)
    expect(install.reps, "a member's forget moved the install's schedule").toBe(9)
    expect(install.state).toBe(2)
    expect(install.due).toBe(MATURE_DUE)
  })

  it('a member\u2019s hand-set due date moves their own row only', async () => {
    const id = seedCard()
    // Days relative to now, because the route refuses a date more than ten years out and a fixed
    // far-future day would drift past that as the calendar moves.
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
    seedSeatRow(id, MEMBER_A, `${day(20)}T09:00:00.000Z`)
    const chosen = day(5)

    const res = await setDue.POST(
      member(tokenA, `cards/${id}/set-due`, { day: chosen, offsetMinutes: 0, confirm: true }),
      ctx(id),
    )
    expect(res.status, await res.clone().text()).toBe(200)
    const body = (await res.json()) as { ran: boolean; newDue: string }
    expect(body.ran).toBe(true)
    expect(body.newDue).toBe(`${chosen}T00:00:00.000Z`)

    expect(seatRow(id, MEMBER_A)!.due).toBe(`${chosen}T00:00:00.000Z`)
    expect(cardRow(id).due, "a member's hand-set date moved the install's schedule").toBe(
      MATURE_DUE,
    )
  })

  it('a member\u2019s undo puts their own row back and the pair cannot be undone twice', async () => {
    const id = seedCard()
    seedSeatRow(id, MEMBER_A)

    const forgotten = await forget.POST(
      member(tokenA, `cards/${id}/forget`, { confirm: true }),
      ctx(id),
    )
    expect(forgotten.status).toBe(200)
    const { undo: pair } = (await forgotten.json()) as {
      undo: { before: unknown; after: unknown }
    }

    const undone = await undo.POST(
      member(tokenA, `cards/${id}/schedule-undo`, pair),
      ctx(id),
    )
    expect(undone.status, await undone.clone().text()).toBe(200)

    const back = seatRow(id, MEMBER_A)!
    expect(back.reps).toBe(9)
    expect(back.state).toBe(2)
    expect(back.due).toBe(MATURE_DUE)
    expect(cardRow(id).reps).toBe(9)

    const again = await undo.POST(member(tokenA, `cards/${id}/schedule-undo`, pair), ctx(id))
    expect(again.status, await again.clone().text()).toBe(409)
    expect(await codeOf(again)).toBe('card_changed_since')
  })

  it('one member\u2019s action does not touch another member\u2019s row', async () => {
    const id = seedCard()
    seedSeatRow(id, MEMBER_A)
    seedSeatRow(id, MEMBER_B)

    const res = await forget.POST(member(tokenA, `cards/${id}/forget`, { confirm: true }), ctx(id))
    expect(res.status).toBe(200)

    expect(seatRow(id, MEMBER_A)!.reps).toBe(0)
    const other = seatRow(id, MEMBER_B)!
    expect(other.reps, "member A's forget moved member B's schedule").toBe(9)
    expect(other.state).toBe(2)

    // B can do the same thing to their own row, which is the point of the row being theirs.
    const bForgot = await forget.POST(
      member(tokenB, `cards/${id}/forget`, { confirm: true }),
      ctx(id),
    )
    expect(bForgot.status, await bForgot.clone().text()).toBe(200)
    expect(seatRow(id, MEMBER_B)!.reps).toBe(0)
    expect(cardRow(id).reps).toBe(9)
  })

  it('a viewer seat gets past the member arm and is refused the capability, which is the other half', async () => {
    const id = seedCard()

    const res = await forget.POST(
      member(viewerToken, `cards/${id}/forget`, { confirm: true }),
      ctx(id),
    )
    // Not `not_owner`: the member arm is open, and what stops a viewer is the capability the route
    // asks for. The two refusals are asserted apart because a route that opened the arm and lost the
    // capability check reads exactly like a route that never opened it.
    expect(res.status, await res.clone().text()).toBe(403)
    expect(await codeOf(res)).toBe('capability_missing')
    expect(cardRow(id).reps).toBe(9)
  })

  it('the install\u2019s own seat still moves the card\u2019s columns, and its own row follows them', async () => {
    const id = seedCard(ownDeckId)

    const res = await forget.POST(
      owner.request(`/api/cards/${id}/forget`, { method: 'POST', json: { confirm: true } }),
      ctx(id),
    )
    expect(res.status, await res.clone().text()).toBe(200)

    const install = cardRow(id)
    expect(install.reps).toBe(0)
    expect(install.state).toBe(0)
    expect(install.due).not.toBe(MATURE_DUE)
    // The split the grade path makes (#8028): the owner writes the card's columns and keeps its own
    // row in step, because the converted readers read the row and the unconverted ones read the card.
    const mine = seatRow(id, ownerActorId())
    expect(mine?.reps).toBe(0)
    expect(mine?.state).toBe(0)
  })
})
