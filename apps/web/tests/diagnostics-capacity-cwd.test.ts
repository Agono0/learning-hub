/**
 * The capacity console answers from the written measurement wherever the process was started.
 *
 * The route resolves its artifact from the working directory, and Next starts with `apps/web` while
 * a test runner or a script started at the repository root does not. Before the route looked in both
 * places, the same handler answered 200 through `scripts/web-vitest.mjs` and 404 when vitest was
 * started at the root - "no measurement has been written" for a file that was on disk.
 */
import { existsSync } from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { OwnerRequest } from './helpers/principal'

const repoRoot = new URL('../../../', import.meta.url).pathname
const appCwd = process.cwd()

describe('GET /api/diagnostics/capacity, started at the repository root', () => {
  afterAll(() => {
    process.chdir(appCwd)
  })

  it('answers the written measurement instead of a 404', async () => {
    expect(existsSync(`${repoRoot}packages/core/src/capacity/capacity.artifact.json`)).toBe(true)
    process.chdir(repoRoot)
    // Imported after the chdir: the route reads process.cwd() when its module evaluates.
    const { GET } = await import('@/server/handlers/diagnostics/capacity/route')
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/capacity'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as { source: string; measurements: unknown[] }
    expect(['database-statistics', 'fixture']).toContain(data.source)
    expect(data.measurements.length).toBeGreaterThan(0)
  })
})
