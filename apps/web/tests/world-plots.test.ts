/**
 * /api/world/plots placement test (ECO-605): an unplaced tree past the
 * fiftieth plot must take its own golden-angle index, not reuse index 50.
 * Harness shape copied from apps/web/tests/insights-handler.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { plotSpiralPosition } from '@learning-hub/core/world'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-plots-test-')), 'plots.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  plots: typeof import('../src/server/handlers/world/plots/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules

/**
 * The route's spiral placement for a given index. It is the shared function rather than a copy of
 * the formula, because the spiral skips the pond and the lantern posts (MKT-40204), so index 51 is
 * the 51st point a tree may take, not the 51st point on the raw spiral.
 */
const spiral = plotSpiralPosition

beforeAll(async () => {
  M = {
    plots: await import('../src/server/handlers/world/plots/route'),
    db: await import('@learning-hub/db'),
  }
  // Fifty existing plots for the default user: the old capped read would
  // report 50 no matter how many more were planted.
  for (let i = 0; i < 51; i++) {
    M.db.addForestPlot({
      userId: 'default',
      treeType: 'tree_oak',
      posX: i,
      posY: 0,
      posZ: 0,
      durationMinutes: 25,
    })
  }
})

describe('POST /api/world/plots (ECO-605)', () => {
  it('places the 52nd tree at allowed spiral slot 51, counting every existing plot', async () => {
    const res = await M.plots.POST(
      Req('http://localhost/api/world/plots', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ treeType: 'tree_oak' }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      plot: { posX: number; posY: number; posZ: number }
    }
    expect(body.ok).toBe(true)

    const expected = spiral(51)
    expect(body.plot.posX).toBeCloseTo(expected.x, 10)
    expect(body.plot.posZ).toBeCloseTo(expected.z, 10)
    expect(body.plot.posY).toBe(0)

    // The old bug: index 50's position, which would sit on top of plot 50.
    const overlapped = spiral(50)
    expect(
      Math.hypot(body.plot.posX - overlapped.x, body.plot.posZ - overlapped.z),
    ).toBeGreaterThan(0.1)
  })

  it('still honors a client-supplied position unchanged', async () => {
    const res = await M.plots.POST(
      Req('http://localhost/api/world/plots', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ treeType: 'tree_pine', posX: 7.25, posY: 0, posZ: -3.5 }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; plot: { posX: number; posZ: number } }
    expect(body.plot.posX).toBe(7.25)
    expect(body.plot.posZ).toBe(-3.5)
  })
})
