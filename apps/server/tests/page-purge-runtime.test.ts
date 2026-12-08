/**
 * The page purge sweep (#3844, PGS-004 rule 5), which now lives in `packages/db` so both hosts can
 * start it, and is re-exported here for the headless server's call sites.
 *
 * The purge used to run only when someone opened the trash screen. These tests pin the sweep that
 * makes it a schedule: every workspace each interval, one workspace's failure not stopping the rest,
 * and a handle that really stops it.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { PAGE_PURGE_INTERVAL_MS, setupPagePurges } from '../src/page-purge-runtime'

const source = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8')

/** The module itself, in the package both hosts depend on. */
const SWEEP = '../../../packages/db/src/page-purge-runtime.ts'

describe('the server page purge sweep', () => {
  it('purges every workspace on its interval, and stops when told to', async () => {
    vi.useFakeTimers()
    const purged: string[] = []
    const runtime = setupPagePurges({
      sweepMs: 10,
      now: () => 1_000,
      workspaces: () => [{ id: 'w1' }, { id: 'w2' }],
      purge: (workspaceId, nowMs) => {
        purged.push(`${workspaceId}@${nowMs}`)
        return workspaceId === 'w2' ? 1 : 0
      },
      log: () => {},
    })
    await vi.advanceTimersByTimeAsync(10)
    runtime.stop()
    await vi.advanceTimersByTimeAsync(50)
    expect(purged).toEqual(['w1@1000', 'w2@1000'])
    vi.useRealTimers()
  })

  it('keeps sweeping after one workspace throws, and says which one', async () => {
    vi.useFakeTimers()
    const purged: string[] = []
    const lines: string[] = []
    const runtime = setupPagePurges({
      sweepMs: 10,
      workspaces: () => [{ id: 'bad' }, { id: 'good' }],
      purge: (workspaceId) => {
        if (workspaceId === 'bad') throw new Error('database is locked')
        purged.push(workspaceId)
        return 0
      },
      log: (line) => lines.push(line),
    })
    await vi.advanceTimersByTimeAsync(10)
    runtime.stop()
    vi.useRealTimers()
    expect(purged).toEqual(['good'])
    expect(lines.join('\n')).toContain('database is locked')
  })

  it('is hourly by default and does not keep the process alive', () => {
    expect(PAGE_PURGE_INTERVAL_MS).toBe(3_600_000)
    expect(source(SWEEP)).toContain('timer.unref?.()')
  })

  it('calls the purge the database package already has instead of a second copy', () => {
    const runtime = source(SWEEP)
    expect(runtime).toContain('purgeExpiredStoredPageTrash')
    // The module that declares it, not the barrel: inside the package it is a sibling import, and
    // `check:server-barrel-imports` still refuses a bare `@learning-hub/db` import anywhere under
    // apps/server/src, because the barrel is what kept that layer from typechecking at all on a
    // 2 GB box.
    expect(runtime).toContain("from './repos/pages'")
  })

  it("keeps the headless server's import path, which is a re-export of that module", () => {
    expect(source('../src/page-purge-runtime.ts')).toContain(
      "export * from '@learning-hub/db/page-purge-runtime'",
    )
  })
})
