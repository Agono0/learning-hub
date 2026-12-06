import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { setupDeletionRuns } from '../src/deletion-runtime'
import type { RunSummary } from '@learning-hub/core/deletion/run'

const empty: RunSummary = { completed: 0, failed: 0, paused: 0, counts: {}, outcomes: [] }
const source = (relative: string) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8')

describe('the server deletion sweep', () => {
  it('sweeps on its interval with the runner it is given, and stops when told to', async () => {
    vi.useFakeTimers()
    const run = vi.fn(() => empty)
    const runtime = setupDeletionRuns({
      sweepMs: 10,
      now: () => '2026-12-05T21:00:00.000Z',
      run,
      reminders: () => [],
      notify: async () => {},
    })
    await vi.advanceTimersByTimeAsync(10)
    await vi.advanceTimersByTimeAsync(10)
    runtime.stop()
    await vi.advanceTimersByTimeAsync(50)
    expect(run).toHaveBeenCalledTimes(2)
    expect(run.mock.calls[0]?.[0]).toMatchObject({ now: '2026-12-05T21:00:00.000Z' })
    vi.useRealTimers()
  })

  it('hands the due reminder and the run outcome to the notifier it is given', async () => {
    vi.useFakeTimers()
    const notices: string[] = []
    const runtime = setupDeletionRuns({
      sweepMs: 10,
      run: () => ({ ...empty, completed: 1 }),
      reminders: () => [{ id: 'r1', scheduledFor: '2026-12-09T00:00:00.000Z' }],
      notify: async (notice) => {
        notices.push(notice.kind)
      },
    })
    await vi.advanceTimersByTimeAsync(10)
    runtime.stop()
    vi.useRealTimers()
    expect(notices).toEqual(['reminder', 'completed'])
  })

  it("does not carry its own copy of the sweep: the order of operations is core's", () => {
    const runtime = source('../src/deletion-runtime.ts')
    expect(runtime).toContain("from '@learning-hub/core/deletion/sweep'")
    expect(runtime).toContain('startDeletionSweepTimer(')
    expect(runtime).not.toContain('setInterval(')
  })
})
