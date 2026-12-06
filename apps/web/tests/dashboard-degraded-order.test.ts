/**
 * The dashboard reads its thirteen sections together (perf audit row 5 on #3159), so a section
 * that throws is recorded when it throws, which is completion order. `degraded` is what the page
 * shows and what a learner reads, so it has to stay in the order the handler declares its
 * sections, not in the order the reads happened to finish.
 *
 * Three sections fail here. In declared order they are `reviews`, then `quest`, then
 * `reviewsToday`; in completion order they are the exact reverse, because the first two wait and
 * the last throws at once. An implementation that keeps completion order answers the reverse.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'dashorder-')), 'db.sqlite')

/** Long enough that two of them overlap clearly, short enough to keep the suite quick. */
const SLOW_MS = 150
const slow = () => new Promise((resolve) => setTimeout(resolve, SLOW_MS))

vi.mock('@learning-hub/db/repos/stats', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/stats')>()
  return {
    ...real,
    // Declared first, fails last.
    getDueCardCount: async () => {
      await slow()
      throw new Error('the due count is unreadable')
    },
    // Declared tenth, fails first. Thrown synchronously, because the handler reads `.reviews`
    // off the result and an async rejection would arrive after that property read.
    getTodayReviewTallies: () => {
      throw new Error('the review tallies are unreadable')
    },
  }
})

vi.mock('@learning-hub/db/repos/quests', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/quests')>()
  return {
    ...real,
    // Declared fifth, fails second.
    getDailyQuest: async () => {
      await slow()
      throw new Error('the quest is unreadable')
    },
  }
})

type Dash = { degraded?: string[]; dueCount: number }

it('names the degraded sections in declared order when they finish out of order', async () => {
  const dashboard = await import('@/server/handlers/dashboard/route')
  const read = async () => {
    const started = performance.now()
    const res = await dashboard.GET(new Request('http://localhost/api/dashboard', 'GET'))
    const body = (await res.json()) as Dash
    return { res, body, elapsed: performance.now() - started }
  }
  // The first request pays opening the database and running its migrations, which is unrelated
  // to how the sections are read and would swamp the overlap this test measures.
  await read()
  const { res, body, elapsed } = await read()

  expect(res.status).toBe(200)
  expect(body.degraded).toEqual(['reviews', 'quest', 'reviewsToday'])
  // A section that failed leaves its rows out rather than claiming the work is done.
  expect(body.dueCount).toBe(0)
  // The two slow failures overlap: serial reads would need 300 ms for them alone.
  expect(elapsed).toBeLessThan(SLOW_MS * 2 - 15)
})
