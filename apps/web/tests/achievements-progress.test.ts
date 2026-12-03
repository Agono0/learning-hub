/**
 * GET /api/achievements progress fields (ECO-809, folder 31-learning-economy-and-forest-world).
 *
 * AS-BUILT: the catalog returned key, title, description and unlock state only.
 * A badge's requirement was an opaque predicate, so the panel could not say how
 * far along a locked badge was. The catalog now carries the counter it measures,
 * the value that unlocks it, the counter's current value and the ratio, all
 * computed from the same counters the unlock check reads.
 * Harness shape copied from apps/web/tests/world-ledger-export.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-achievements-progress-')), 'ach.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  achievements: typeof import('../src/server/handlers/achievements/route')
  core: typeof import('@learning-hub/core')
}
let M: Modules

type Row = {
  key: string
  title: string
  description: string
  unlocked: boolean
  unlockedAt: string | null
  metric: string
  target: number
  current: number
  ratio: number
}
type Payload = { catalog: Row[]; stats: Record<string, number>; newlyUnlocked: string[] }

async function get(): Promise<{ status: number; body: Payload }> {
  const res = await M.achievements.GET(new Request('http://localhost/api/achievements'))
  return { status: res.status, body: (await res.json()) as Payload }
}

beforeAll(async () => {
  M = {
    achievements: await import('../src/server/handlers/achievements/route'),
    core: await import('@learning-hub/core'),
  }
})

describe('GET /api/achievements progress fields', () => {
  it('carries metric, target, current and ratio for every badge', async () => {
    const res = await get()
    expect(res.status).toBe(200)
    expect(res.body.catalog).toHaveLength(M.core.ACHIEVEMENTS.length)
    for (const row of res.body.catalog) {
      expect(row.metric.length).toBeGreaterThan(0)
      expect(row.target).toBeGreaterThan(0)
      expect(row.current).toBeGreaterThanOrEqual(0)
      expect(row.ratio).toBeGreaterThanOrEqual(0)
      expect(row.ratio).toBeLessThanOrEqual(1)
    }
  })

  it('matches the catalog requirement, so the two cannot drift', async () => {
    const res = await get()
    for (const row of res.body.catalog) {
      const badge = M.core.ACHIEVEMENTS.find((a) => a.key === row.key)
      expect(badge?.metric).toBe(row.metric)
      expect(badge?.target).toBe(row.target)
    }
  })

  it('reads 1 for an unlocked badge and below 1 for a locked one', async () => {
    const res = await get()
    for (const row of res.body.catalog) {
      if (row.unlocked) expect(row.ratio).toBe(1)
      else expect(row.ratio).toBeLessThan(1)
    }
  })

  it('keeps the stats the ratio is derived from in the same response', async () => {
    const res = await get()
    for (const row of res.body.catalog) {
      const value = res.body.stats[row.metric]
      expect(typeof value).toBe('number')
      expect(row.current).toBe(Math.max(0, value ?? 0))
    }
  })
})
