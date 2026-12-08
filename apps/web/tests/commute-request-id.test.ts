/**
 * POST /api/audio/circadian/commute — a resend of a POST that already landed must not grade its
 * cards again (#2953, defect 4). The route answers success after it commits, so a client whose
 * response was lost resends, and without an id nothing could tell that from a new round.
 * Isolated temp DB.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { count, eq } from 'drizzle-orm'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-commute-id-')), 'c.db')

type Modules = {
  route: typeof import('../app/api/audio/circadian/commute/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules
let cardId: number

const post = (extra: Record<string, unknown>) =>
  M.route.POST(
    new Request('http://localhost/api/audio/circadian/commute', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify({
        sessionMode: 'commute',
        cardsReviewed: 1,
        durationSeconds: 30,
        handsFreeInputs: [
          { cardId, inputType: 'manual_tap', grade: 3, latencyMs: 1500, timestamp: 'x' },
        ],
        ...extra,
      }),
    }),
  )

const reviews = () =>
  M.db.db
    .select({ n: count() })
    .from(M.db.revlog)
    .where(eq(M.db.revlog.cardId, cardId))
    .all()[0]!.n

const sessions = () =>
  M.db.db.select({ n: count() }).from(M.db.circadianAudioSessions).all()[0]!.n

/** What the round earned: the XP it was awarded and the streak it moved. */
const awards = () => ({
  xp: M.db.db.select({ n: count() }).from(M.db.xpEvents).all()[0]!.n,
  streaks: JSON.stringify(M.db.db.select().from(M.db.streaks).all()),
})

beforeAll(async () => {
  M = {
    route: await import('../app/api/audio/circadian/commute/route'),
    db: await import('@learning-hub/db'),
  }
  const deckId = M.db.db.insert(M.db.decks).values({ name: 'D' }).returning().all()[0]!.id
  cardId = M.db.db
    .insert(M.db.cards)
    .values({
      deckId,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      content: { basic: { front: 'Q', back: 'A' } },
    })
    .returning()
    .all()[0]!.id
})

describe('commute POST resend', () => {
  it('grades a round once when the same request id arrives twice', async () => {
    const first = await post({ requestId: 'req-aaaaaaaa-1' })
    expect(first.status).toBe(200)
    expect(((await first.json()) as { gradedCount: number }).gradedCount).toBe(1)
    expect(reviews()).toBe(1)
    const sessionsAfterFirst = sessions()
    const awardsAfterFirst = awards()

    const again = await post({ requestId: 'req-aaaaaaaa-1' })
    expect(again.status).toBe(200)
    const body = (await again.json()) as { gradedCount: number; duplicate?: boolean }
    // Nothing is graded, recorded or earned a second time.
    expect(reviews()).toBe(1)
    expect(sessions()).toBe(sessionsAfterFirst)
    expect(awards()).toEqual(awardsAfterFirst)
    // And the answer names what the first POST graded, rather than a second round.
    expect(body.gradedCount).toBe(1)
    expect(body.duplicate).toBe(true)
  })

  it('treats a different request id as a new round', async () => {
    const before = reviews()
    const xpBefore = awards().xp
    const res = await post({ requestId: 'req-bbbbbbbb-2' })
    expect(((await res.json()) as { gradedCount: number }).gradedCount).toBe(1)
    expect(reviews()).toBe(before + 1)
    // A real second round does earn, so the duplicate case above is not passing on nothing.
    expect(awards().xp).toBe(xpBefore + 1)
  })

  it('leaves a request with no id as it was: every POST is graded', async () => {
    const before = reviews()
    await post({})
    await post({})
    expect(reviews()).toBe(before + 2)
  })
})
