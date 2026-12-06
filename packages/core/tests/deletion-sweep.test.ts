import { describe, expect, it, vi } from 'vitest'
import { deletionSweep, startDeletionSweepTimer, SWEEP_INTERVAL_MS } from '../src/deletion/sweep'
import {
  completedNotice,
  deletionNotices,
  notifyQuietly,
  reminderNotice,
} from '../src/deletion/notify'
import type { RunSummary } from '../src/deletion/run'

const empty = (): RunSummary => ({ completed: 0, failed: 0, paused: 0, counts: {}, outcomes: [] })

describe('the deletion sweep', () => {
  it('runs the reminders before the run and the outcome notices after it', async () => {
    const order: string[] = []
    const result = await deletionSweep({
      dueReminders: () => {
        order.push('reminders')
        return [{ scheduledFor: '2026-12-09T00:00:00.000Z' }]
      },
      run: () => {
        order.push('run')
        return { ...empty(), completed: 1 }
      },
      notifier: (notice) => {
        order.push(`notice:${notice.kind}`)
      },
      log: () => {},
    })
    // Reminders go one at a time so a failed one can be put back, which puts the send between the
    // reminder read and the run; the outcome notices still follow the run.
    expect(order).toEqual(['reminders', 'notice:reminder', 'run', 'notice:completed'])
    expect(result.notices).toEqual({ sent: 2, failed: 0 })
  })

  it('sends one notice per outcome class, not one per account', async () => {
    const seen: string[] = []
    await deletionSweep({
      run: () => ({ ...empty(), completed: 5, failed: 2, paused: 3 }),
      notifier: (notice) => {
        seen.push(notice.kind)
      },
      log: () => {},
    })
    expect(seen).toEqual(['completed', 'failed', 'paused'])
  })

  it('counts a notifier that throws as a delivery failure and still finishes the sweep', async () => {
    const result = await deletionSweep({
      run: () => ({ ...empty(), completed: 1 }),
      notifier: () => {
        throw new Error('sender down')
      },
      log: () => {},
    })
    expect(result.summary.completed).toBe(1)
    expect(result.notices).toEqual({ sent: 0, failed: 1 })
  })

  it('does nothing at all when there is no request, no reminder and no notifier', async () => {
    const log = vi.fn()
    const result = await deletionSweep({ run: empty, log })
    expect(result.notices).toEqual({ sent: 0, failed: 0 })
    expect(log).not.toHaveBeenCalled()
  })

  it('keeps the timer alive when the run throws, and reports it once per sweep', async () => {
    vi.useFakeTimers()
    const log = vi.fn()
    const run = vi.fn(() => {
      throw new Error('database locked')
    })
    const timer = startDeletionSweepTimer({ run, intervalMs: 10, log })
    await vi.advanceTimersByTimeAsync(10)
    await vi.advanceTimersByTimeAsync(10)
    timer.stop()
    expect(run).toHaveBeenCalledTimes(2)
    expect(log).toHaveBeenCalledTimes(2)
    expect(String(log.mock.calls[0]?.[0])).toContain('database locked')
    vi.useRealTimers()
  })

  it('runs one sweep on demand through the same deps the timer uses', async () => {
    const run = vi.fn(empty)
    const timer = startDeletionSweepTimer({ run, intervalMs: SWEEP_INTERVAL_MS, log: () => {} })
    const result = await timer.once()
    timer.stop()
    expect(run).toHaveBeenCalledTimes(1)
    expect(result?.summary.completed).toBe(0)
  })

  it('puts a reminder back when it did not land, and sends it on the next sweep', async () => {
    const release = vi.fn()
    const sent: string[] = []
    let fail = true
    const deps = {
      dueReminders: () => [{ scheduledFor: '2026-12-09T00:00:00.000Z', release }],
      run: empty,
      notifier: (notice: { body: string }) => {
        if (fail) throw new Error('push down')
        sent.push(notice.body)
      },
      log: () => {},
    }
    const first = await deletionSweep(deps)
    expect(first.notices).toEqual({ sent: 0, failed: 1 })
    expect(release).toHaveBeenCalledTimes(1)

    fail = false
    const second = await deletionSweep(deps)
    expect(second.notices).toEqual({ sent: 1, failed: 0 })
    expect(sent[0]).toContain('2026-12-09T00:00:00.000Z')
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('puts a reminder back when the host has no sender at all, rather than losing it', async () => {
    const release = vi.fn()
    await deletionSweep({
      dueReminders: () => [{ scheduledFor: '2026-12-09T00:00:00.000Z', release }],
      run: empty,
      log: () => {},
    })
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('returns null from once() when the run throws, so a caller can tell it did not happen', async () => {
    const timer = startDeletionSweepTimer({
      run: () => {
        throw new Error('no database')
      },
      log: () => {},
    })
    await expect(timer.once()).resolves.toBeNull()
    timer.stop()
  })
})

describe('the deletion notices', () => {
  it('states the date and how to stop it in the one reminder', () => {
    const notice = reminderNotice({ scheduledFor: '2026-12-09T00:00:00.000Z' })
    expect(notice.body).toContain('2026-12-09T00:00:00.000Z')
    expect(notice.body).toContain('cancel')
    expect(notice.body).toContain('one reminder')
    expect(notice.url).toBe('/settings/account-deletion')
  })

  it('does not tell a deleted person that the device copy is gone as well', () => {
    const body = completedNotice().body
    expect(body).toContain('device')
    expect(body).toContain('separate')
  })

  it('says the account is intact when the run failed', () => {
    const failed = deletionNotices({ ...empty(), failed: 1 })
    expect(failed).toHaveLength(1)
    expect(failed[0]?.body).toContain('intact')
  })

  it('sends nothing when no notifier is supplied, and does not pretend to', async () => {
    await expect(notifyQuietly(undefined, [completedNotice()])).resolves.toEqual({
      sent: 0,
      failed: 0,
    })
  })
})
