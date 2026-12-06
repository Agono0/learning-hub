/**
 * POST and GET /api/tutor/voice-session, driven against an isolated, EMPTY temp database.
 *
 * Two things are under test here that the pure suite cannot prove (spec 46.05 MTC-504):
 * 1. A session is recorded for the verified owner, and a reveal is what makes it readable by the card's
 *    next review.
 * 2. The route is practice, not a review: a rung-4 session must leave the card's FSRS state and the
 *    revlog exactly as it found them. The last case reads the route's own source so a future edit that
 *    starts grading has to delete a test to do it.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tutor-practice-')), 'api.db')

type Handlers = {
  get: typeof import('@/server/handlers/tutor/voice-session/route').GET
  post: typeof import('@/server/handlers/tutor/voice-session/route').POST
}

let H: Handlers
let owner: TestOwner
/** A real second principal: its own verified session, so "another owner" is not just a missing cookie. */
let other: { request(path: string): Request }
let createVerifiedSession: (typeof import('@learning-hub/db'))['createVerifiedSession']
let db: (typeof import('@learning-hub/db'))['db']
let cards: (typeof import('@learning-hub/db'))['cards']
let decks: (typeof import('@learning-hub/db'))['decks']
let revlog: (typeof import('@learning-hub/db'))['revlog']
let practiceRepo: (typeof import('@learning-hub/db'))['tutorPracticeSessionsRepo']

const PATH = '/api/tutor/voice-session'

/**
 * A verified session for an actor that is not the paired owner. A single-owner install refuses a
 * second pairing, so the second principal is minted directly through the same session code.
 */
function strangerSession(actorId: string): { request(path: string): Request } {
  const { token } = createVerifiedSession({ actorId, kind: 'browser', deviceLabel: 'test' }, { db })
  return {
    request: (path) =>
      new Request(new URL(path, 'http://localhost:3000'), {
        headers: {
          cookie: `lh_session=${encodeURIComponent(token)}`,
          host: 'localhost:3000',
          'sec-fetch-site': 'same-origin',
        },
      }),
  }
}

beforeAll(async () => {
  H = {
    get: (await import('@/server/handlers/tutor/voice-session/route')).GET,
    post: (await import('@/server/handlers/tutor/voice-session/route')).POST,
  }
  const M = await import('@learning-hub/db')
  ;({ db, cards, decks, revlog, tutorPracticeSessionsRepo: practiceRepo } = M)
  createVerifiedSession = M.createVerifiedSession
  owner = await makeTestOwner()
  other = strangerSession('stranger-actor')
  db.insert(decks).values({ id: 1, name: 'Tutor Practice Deck' }).onConflictDoNothing().run()
  db.insert(cards)
    .values({
      id: 501,
      deckId: 1,
      type: 'basic',
      content: {
        basic: { front: 'What does the Raft leader commit first?', back: 'The current term entry' },
      },
      due: '2026-12-01T00:00:00.000Z',
    })
    .onConflictDoNothing()
    .run()
})

const start = (body: Record<string, unknown> = {}) =>
  H.post(
    owner.request(PATH, {
      method: 'POST',
      json: {
        action: 'start',
        topic: 'Raft consensus',
        cardId: 501,
        userTranscript: '',
        currentRung: 1,
        attemptCount: 0,
        history: [],
        ...body,
      },
    }),
  )

const turn = (body: Record<string, unknown> = {}) =>
  H.post(
    owner.request(PATH, {
      method: 'POST',
      json: {
        action: 'turn',
        topic: 'Raft consensus',
        cardId: 501,
        userTranscript: 'I do not know',
        currentRung: 3,
        attemptCount: 2,
        history: [],
        ...body,
      },
    }),
  )

describe('tutor voice session practice record', () => {
  it('refuses an anonymous caller on both methods', async () => {
    const anonPost = await H.post(
      new Request(new URL(PATH, 'http://localhost:3000'), {
        method: 'POST',
        headers: { 'content-type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({ action: 'start', topic: 'Raft' }),
      }),
    )
    expect(anonPost.status).toBe(401)
    const anonGet = await H.get(
      new Request(new URL(PATH, 'http://localhost:3000'), { headers: { host: 'localhost:3000' } }),
    )
    expect(anonGet.status).toBe(401)
  })

  it('opens a session for the verified owner on start', async () => {
    const res = await start()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
    expect(body.nextRung).toBe(1)
    expect(typeof body.sessionId).toBe('string')
    const row = practiceRepo.getTutorPracticeSession(owner.actorId, body.sessionId, { db })
    expect(row?.cardId).toBe(501)
    expect(row?.turnCount).toBe(1)
    expect(row?.finalRung).toBe(1)
    expect(row?.revealedAnswer).toBe(false)
    // The owner is the session's actor id, never a body field.
    expect(row?.ownerId).toBe(owner.actorId)
  })

  it('folds later turns into the same session and records a reveal', async () => {
    const started = await (await start()).json()
    // A real help request is what walks the ladder up a rung; an ordinary turn stays where it is.
    const revealed = await (
      await turn({
        sessionId: started.sessionId,
        currentRung: 3,
        attemptCount: 2,
        userTranscript: 'I am stuck, please give me a hint',
      })
    ).json()
    expect(revealed.nextRung).toBe(4)
    expect(revealed.revealedAnswer).toBe(true)
    expect(revealed.sessionId).toBe(started.sessionId)
    const row = practiceRepo.getTutorPracticeSession(owner.actorId, started.sessionId, { db })
    expect(row?.finalRung).toBe(4)
    expect(row?.revealedAnswer).toBe(true)
    expect(row?.turnCount).toBe(2)
    expect(row?.completedAt).not.toBeNull()
  })

  it('never touches the card review history, even when the answer is revealed', async () => {
    const before = db.select().from(cards).where(eq(cards.id, 501)).get()
    const revlogBefore = db.select().from(revlog).all().length
    const started = await (await start()).json()
    await (await turn({ sessionId: started.sessionId, currentRung: 3, attemptCount: 2 })).json()
    const after = db.select().from(cards).where(eq(cards.id, 501)).get()
    expect(after?.reps).toBe(before?.reps)
    expect(after?.due).toBe(before?.due)
    expect(after?.state).toBe(before?.state)
    expect(after?.stability).toBe(before?.stability)
    expect(after?.lapses).toBe(before?.lapses)
    expect(db.select().from(revlog).all().length).toBe(revlogBefore)
  })

  it('reads the card session back for its owner only', async () => {
    const started = await (await start()).json()
    await (await turn({ sessionId: started.sessionId })).json()

    const mine = await (await H.get(owner.request(`${PATH}?cardId=501&limit=5`))).json()
    expect(mine.ok).toBe(true)
    expect(mine.sessions.some((s: { id: string }) => s.id === started.sessionId)).toBe(true)
    expect(mine.sessions[0]).not.toHaveProperty('ownerId')

    // A second verified principal is refused outright: this install has one owner, and the route
    // reads only that owner's practice history.
    const theirs = await H.get(other.request(`${PATH}?cardId=501`))
    expect(theirs.status).toBe(403)
    expect((await theirs.json()).code).toBe('not_owner')
  })

  it('starts a new session instead of failing when the id is not this owner', async () => {
    const started = await (await start()).json()
    const foreign = await (await turn({ sessionId: 'not-a-session', currentRung: 2 })).json()
    expect(foreign.ok).toBe(true)
    expect(foreign.sessionId).not.toBe(started.sessionId)
    expect(
      practiceRepo.getTutorPracticeSession(owner.actorId, foreign.sessionId, { db }),
    ).toBeDefined()
  })

  it('records a cardless session by topic', async () => {
    const res = await (
      await start({ cardId: undefined, topic: '  Photosynthesis  light reactions ' })
    ).json()
    const row = practiceRepo.getTutorPracticeSession(owner.actorId, res.sessionId, { db })
    expect(row?.cardId).toBeNull()
    expect(row?.topicKey).toBe('photosynthesis light reactions')
  })

  it('keeps the route out of the grading path at the source level', () => {
    const source = readFileSync(
      join(WEB, 'src/server/handlers/tutor/voice-session/route.ts'),
      'utf8',
    )
    // Practice, not review: no revlog write, no review service, no FSRS reschedule anywhere in the route.
    expect(source).not.toMatch(/from '@learning-hub\/db'.*revlog/)
    expect(source).not.toMatch(/review-service|rescheduleCardHistory|executeReview/)
    expect(source).toMatch(/TUTOR_CAPABILITY/)
  })
})
