/**
 * The deletion sweep starts in the web app's process (spec 22.17, REL-1905).
 *
 * Two things are checked here, and the second is the one that matters: that the web host's boot hook
 * starts a sweep, and that neither host carries its own copy of the order of operations. A second
 * implementation is how one host keeps the pause check and the other forgets it, so the wiring test
 * reads both hosts' sources and refuses a `setInterval` in either.
 *
 * The hook is `src/instrumentation-node.ts`, reached from `src/instrumentation.ts` behind its
 * `NEXT_RUNTIME === 'nodejs'` test. The boot wiring is read from that source rather than driven
 * through `register()` for two reasons: driving it boots the whole Node runtime (migrations,
 * catalogs, the backup ticker) inside a unit test, and the version of this file that did drive
 * `register()` imported the root-level `apps/web/instrumentation.ts`, which Next ignores once the app
 * has a `src` directory - so it was green about a file no deployment ever loaded. That file is gone.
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
})

describe('the web app deletion sweep', () => {
  it('starts from the boot hook Next calls, and only when its switch says on', () => {
    const hook = repoFile('src/instrumentation-node.ts')
    // The Node half is only reached from the hook Next loads, behind its runtime test.
    expect(repoFile('src/instrumentation.ts')).toContain("process.env.NEXT_RUNTIME === 'nodejs'")
    expect(repoFile('src/instrumentation.ts')).toContain("import('./instrumentation-node')")
    // Called from registerNodeRuntime, not defined and left unused.
    expect(hook).toContain('await startDeletionSweep()')
    // Off by default: the switch has to say `on`, and the old inverse variable is not consulted.
    expect(hook).toContain("if (process.env.LH_DELETION_TICK !== 'on') return")
    expect(hook).not.toContain('LEARNING_HUB_DELETION_SWEEP')
    // The address is the owner's own, resolved per notice rather than once at boot.
    expect(hook).toContain('start({ mailAddress: () => ownerMailAddress() })')
  })

  it('starts one sweep per process, not one per call', async () => {
    const { startDeletionSweep } = await import('../src/server/deletion-sweep')
    expect(startDeletionSweep({ intervalMs: 60_000 }).started).toBe(true)
    expect(startDeletionSweep({ intervalMs: 60_000 }).started).toBe(false)
  })

  it('reports whether it is running, and stops when told to', async () => {
    const { deletionSweepRunning, startDeletionSweep, stopDeletionSweep } = await import(
      '../src/server/deletion-sweep'
    )
    stopDeletionSweep()
    expect(deletionSweepRunning()).toBe(false)
    startDeletionSweep({ intervalMs: 60_000 })
    expect(deletionSweepRunning()).toBe(true)
    stopDeletionSweep()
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
