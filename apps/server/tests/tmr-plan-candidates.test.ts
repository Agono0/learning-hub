/**
 * GET /cognitive/tmr/plan selected the wrong end of its candidate list.
 *
 * The handler ranks candidates by fragility descending and then called `.slice(q.limit ?? 12)`,
 * which drops the first `limit` entries and keeps the rest: the default request asked for the
 * twelve LEAST fragile cards, and a night with fewer than twelve candidates was planned from an
 * empty list. `slice(0, limit)` is what "the most fragile n" means.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { fragilityScore, toConsolidationCandidates } from '@learning-hub/core'
import { cards, db, decks } from '@learning-hub/db'
import { prototypeExemplarRouteJson } from '../src/routes'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tmr-')), 'db.sqlite')

/** Cards that qualify for the plan (review state, live stability), one per stability value. */
async function seed(stabilities: number[]): Promise<number[]> {
  const [deck] = await db.insert(decks).values({ name: `tmr-test-${stabilities.join('-')}-${Date.now()}` }).returning()
  const rows = await db
    .insert(cards)
    .values(
      stabilities.map((stability) => ({
        deckId: deck!.id,
        type: 'basic' as const,
        content: { front: 'q', back: 'a' },
        due: new Date(Date.now() + 86_400_000).toISOString(),
        stability,
        difficulty: 5,
        state: 2,
      })),
    )
    .returning({ id: cards.id })
  return rows.map((r) => r.id)
}

const plan = () => prototypeExemplarRouteJson('GET', '/cognitive/tmr/plan')

describe('GET /cognitive/tmr/plan', () => {
  beforeEach(async () => {
    await db.delete(cards)
    await db.delete(decks)
  })

  it('plans the candidates it has when there are fewer than the default limit', async () => {
    await seed([1, 2, 3])
    const { status, data } = await plan()
    expect(status).toBe(200)
    expect(data.candidatesSelected).toBe(3)
  })

  it('keeps the twelve most fragile of twenty, not the twelve least', async () => {
    const ids = await seed(Array.from({ length: 20 }, (_, i) => 0.5 + i))
    const { data } = await plan()

    const all = toConsolidationCandidates(
      ids.map((id, i) => ({ id, stability: 0.5 + i, difficulty: 5 })),
    )
    const mostFragile = [...all]
      .sort((a, b) => fragilityScore(b) - fragilityScore(a))
      .slice(0, 12)
      .map((c) => c.cardId)
      .sort((a, b) => a - b)

    expect(data.candidatesSelected).toBe(12)
    const cues = data.cues as { cardId: number }[]
    const scheduled = [...new Set([...cues.map((c) => c.cardId), ...(data.unscheduledCardIds as number[])])]
    expect(scheduled.sort((a, b) => a - b)).toEqual(mostFragile)
  })
})
