/**
 * /api/courses/teaching by deck (issue #2854 class, studios): a studio that works on one deck asks
 * which course that deck belongs to before it writes anything.
 *
 * A course's exercise cards live in one deck (`courses.deckId`), so the deck names the course. A
 * deck that belongs to no course is an answer with `courseId: null`, not a bad request, and the
 * studio leaves it alone. The write that follows is the learner's own adaptation, which is the
 * layer the review route resolves into the session.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-teachdeck-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/courses/teaching/route')
let courseDeckId = 0
let looseDeckId = 0

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  client.delete(db.courses).run()
  client.delete(db.tracks).run()
  client.delete(db.decks).run()
  const track = client.insert(db.tracks).values({ title: 'Physics' }).returning().all()[0]!
  courseDeckId = client.insert(db.decks).values({ name: 'Mechanics cards' }).returning().all()[0]!.id
  looseDeckId = client.insert(db.decks).values({ name: 'A deck of my own' }).returning().all()[0]!.id
  client
    .insert(db.courses)
    .values({
      trackId: track.id,
      title: 'Mechanics',
      language: 'en',
      publishedAt: 1_700_000_000_000,
      enrollmentMode: 'open',
      deckId: courseDeckId,
    })
    .run()
  R = await import('../src/server/handlers/courses/teaching/route')
})

interface Read {
  ok: boolean
  courseId?: number | null
  resolved?: unknown
  adaptation?: { teaching?: Record<string, unknown> } | null
}

const get = async (query: string) =>
  (await (await R.GET(new Request(`http://x/api/courses/teaching?${query}`))).json()) as Read

const post = async (body: unknown) =>
  (await (
    await R.POST(
      new Request('http://x/api/courses/teaching', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )
  ).json()) as Read

describe('a deck names its course', () => {
  it('answers with the course whose exercise cards live in the deck', async () => {
    const read = await get(`deckId=${courseDeckId}`)
    expect(read.ok).toBe(true)
    expect(read.courseId).toBeGreaterThan(0)
  })

  it('answers with no course for a deck of the learner\u2019s own, instead of guessing one', async () => {
    const read = await get(`deckId=${looseDeckId}`)
    expect(read.ok).toBe(true)
    expect(read.courseId).toBeNull()
  })

  it('writes the learner\u2019s own order for that course, and the resolution carries it', async () => {
    const read = await get(`deckId=${courseDeckId}`)
    const courseId = read.courseId!
    const saved = await post({ action: 'adaptation', courseId, teaching: { order: 'interleaved' } })
    expect(saved.ok).toBe(true)
    expect(saved.adaptation?.teaching?.order).toBe('interleaved')
    const after = await get(`courseId=${courseId}`)
    expect(JSON.stringify(after.resolved)).toContain('interleaved')
  })
})

describe('what the teaching payload carries (#5937)', () => {
  it('sends each profile label, blurb and teaching, and not the cited mechanisms or notYet prose', async () => {
    const res = await R.GET(new Request(`http://x/api/courses/teaching?deckId=${courseDeckId}`))
    const body = (await res.json()) as { profiles: Record<string, unknown>[] }
    expect(Array.isArray(body.profiles)).toBe(true)
    expect(body.profiles.length).toBeGreaterThan(0)
    // The cited reasoning stays in core as the next agent's note. It used to cross the wire here to
    // a client that declared it in its type and never rendered it, which is the state #5937 was
    // filed about: not that the prose was written, but that it was sent.
    for (const profile of body.profiles) {
      expect(Object.keys(profile).sort()).toEqual(['blurb', 'id', 'label', 'teaching'])
    }
  })
})
