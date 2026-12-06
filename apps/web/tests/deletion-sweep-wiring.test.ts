/**
 * The deletion sweep starts in the web app's process (spec 22.17, REL-1905).
 *
 * Two things are checked here, and the second is the one that matters: that `register()` actually
 * starts a sweep, and that neither host carries its own copy of the order of operations. A second
 * implementation is how one host keeps the pause check and the other forgets it, so the wiring test
 * reads both hosts' sources and refuses a `setInterval` in either.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-delsweep-')), 'sweep.db')

// Paths are relative to apps/web and resolved from this file, not from process.cwd(), so the test
// reads the same files whether vitest starts in the repo root or in the package.
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const repoFile = (relative: string) => readFileSync(join(WEB, relative), 'utf8')

afterEach(async () => {
  const { stopDeletionSweep } = await import('../src/server/deletion-sweep')
  stopDeletionSweep()
  delete process.env.LEARNING_HUB_DELETION_SWEEP
  delete process.env.NEXT_RUNTIME
})

describe('the web app deletion sweep', () => {
  it('starts a sweep when Next calls register()', async () => {
    const { deletionSweepRunning } = await import('../src/server/deletion-sweep')
    const { register } = await import('../instrumentation')
    expect(deletionSweepRunning()).toBe(false)
    await register()
    expect(deletionSweepRunning()).toBe(true)
  })

  it('starts one sweep per process, not one per call', async () => {
    const { startDeletionSweep } = await import('../src/server/deletion-sweep')
    expect(startDeletionSweep({ intervalMs: 60_000 }).started).toBe(true)
    expect(startDeletionSweep({ intervalMs: 60_000 }).started).toBe(false)
  })

  it('does not start in an edge runtime, and does not start when told not to sweep here', async () => {
    const { deletionSweepRunning } = await import('../src/server/deletion-sweep')
    const { register } = await import('../instrumentation')
    process.env.NEXT_RUNTIME = 'edge'
    await register()
    delete process.env.NEXT_RUNTIME
    expect(deletionSweepRunning()).toBe(false)
    process.env.LEARNING_HUB_DELETION_SWEEP = 'off'
    await register()
    expect(deletionSweepRunning()).toBe(false)
  })

  it('leaves the order of operations to core in both hosts', () => {
    const web = repoFile('src/server/deletion-sweep.ts')
    const server = repoFile('../server/src/deletion-runtime.ts')
    for (const host of [web, server]) {
      expect(host).toContain("from '@learning-hub/core/deletion/sweep'")
      expect(host).toContain('startDeletionSweepTimer(')
      expect(host).not.toContain('setInterval(')
    }
  })

  it('runs the database runner and the reminder read from the same module the server uses', async () => {
    const sweep = await import('@learning-hub/core/deletion/sweep')
    const web = repoFile('src/server/deletion-sweep.ts')
    expect(web).toContain('runDueDeletions(')
    expect(web).toContain('deletionRemindersDue(')
    expect(typeof sweep.startDeletionSweepTimer).toBe('function')
  })
})
