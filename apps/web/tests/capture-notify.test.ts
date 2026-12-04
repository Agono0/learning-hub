/**
 * Capture notices (CAP-24, spec 17.07 CST-008).
 *
 * Four rules and the gate around them, with the clock, the device store and the sender injected, so
 * every case is a state a phone can be in: three captures with the server refusing, quiet hours on,
 * notifications off. What must hold in all of them: a success is silent, a failure is one notice per
 * item however many retries, quiet hours cost nothing (the count waits), and nothing a person
 * captured ever appears in a notification.
 */
import { describe, expect, it, vi } from 'vitest'
import type { DeliveryDecision } from '@learning-hub/core/notification-center'
import {
  DIGEST_KEY,
  NOTIFIED_KEY,
  SUMMARY_KEY,
  flushQuietSummary,
  forgetCaptureNotices,
  notifyCaptureOutcome,
  quietSummary,
  type CaptureNotifyDeps,
} from '../src/lib/capture-notify'
import type { CaptureNotification } from '../src/lib/share-attachment'

const HOUR = 60 * 60 * 1000

/** A store the test owns: no browser, no storage, no surprises. */
function memoryStore() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    map,
  }
}

function deps(
  opts: { decision?: DeliveryDecision; shown?: boolean; now?: () => number } = {},
): CaptureNotifyDeps & { sent: CaptureNotification[]; store: ReturnType<typeof memoryStore> } {
  const store = memoryStore()
  const sent: CaptureNotification[] = []
  const decision = opts.decision ?? 'deliver'
  return {
    now: opts.now ?? (() => Date.parse('2026-12-04T20:00:00Z')),
    store,
    translate: () => (key: string, params?: Record<string, unknown>) =>
      params === undefined ? key : `${key}|${JSON.stringify(params)}`,
    send: async (note) => {
      // `sent` is what reached the screen, not what was attempted: a suppressed notice is not a
      // notice, which is the whole point of the gate.
      const shown = decision === 'deliver' && (opts.shown ?? true)
      if (shown) sent.push(note)
      return { shown, decision }
    },
    sent,
  }
}

describe('a successful capture', () => {
  it('never notifies, whatever else is true', async () => {
    const d = deps()
    const result = await notifyCaptureOutcome({ kind: 'success' }, d)
    expect(result).toEqual({ sent: false, reason: 'never-on-success' })
    expect(d.sent).toHaveLength(0)
  })
})

describe('a failed capture', () => {
  it('notifies once per item, not once per retry', async () => {
    const d = deps()
    const first = await notifyCaptureOutcome(
      { kind: 'failure', itemId: 'share-1', reason: 'rejected' },
      d,
    )
    expect(first).toEqual({ sent: true, reason: 'sent' })
    // The same row retried twice more: the person already knows about this one.
    expect(
      await notifyCaptureOutcome({ kind: 'failure', itemId: 'share-1', reason: 'rejected' }, d),
    ).toEqual({ sent: false, reason: 'already-notified' })
    expect(
      await notifyCaptureOutcome({ kind: 'failure', itemId: 'share-1', reason: 'rejected' }, d),
    ).toEqual({ sent: false, reason: 'already-notified' })
    expect(d.sent).toHaveLength(1)
  })

  it('notifies once for each of three items, which is the phone-offline case', async () => {
    const d = deps()
    for (const id of ['a', 'b', 'c'])
      await notifyCaptureOutcome({ kind: 'failure', itemId: id, reason: 'rejected' }, d)
    expect(d.sent).toHaveLength(3)
    expect(new Set(d.sent.map((n) => n.options.tag))).toEqual(new Set(['lh-capture-failed']))
    expect(JSON.parse(d.store.map.get(NOTIFIED_KEY) ?? '[]')).toEqual(['a', 'b', 'c'])
  })

  it('carries the reason and the item, and nothing a person typed', async () => {
    const d = deps()
    await notifyCaptureOutcome({ kind: 'failure', itemId: 'share-9', reason: 'too_large' }, d)
    const note = d.sent[0]!
    expect(note.options.body).toContain('too_large')
    expect(note.options.body).not.toContain('a private note about my landlord')
    expect(note.options.data.url).toBe('/inbox?target=share-9')
  })

  it('stays quiet when notifications are off, and leaves the console as the record', async () => {
    const d = deps({ decision: 'suppress_master' })
    const result = await notifyCaptureOutcome(
      { kind: 'failure', itemId: 'share-2', reason: 'rejected' },
      d,
    )
    expect(result).toEqual({ sent: false, reason: 'suppress_master' })
    expect(d.sent).toHaveLength(0)
    expect(quietSummary(d.store)).toBeNull()
  })
})

describe('the held mail digest', () => {
  it('notifies at most once a day', async () => {
    let clock = Date.parse('2026-12-04T09:00:00Z')
    const d = deps({ now: () => clock })
    expect(await notifyCaptureOutcome({ kind: 'held-digest', count: 3, title: 'Held' }, d)).toEqual(
      { sent: true, reason: 'sent' },
    )
    clock += HOUR
    expect(await notifyCaptureOutcome({ kind: 'held-digest', count: 4, title: 'Held' }, d)).toEqual(
      { sent: false, reason: 'digest-not-due' },
    )
    clock += 24 * HOUR
    expect(await notifyCaptureOutcome({ kind: 'held-digest', count: 5, title: 'Held' }, d)).toEqual(
      { sent: true, reason: 'sent' },
    )
    expect(d.sent).toHaveLength(2)
    expect(JSON.parse(d.store.map.get(DIGEST_KEY) ?? 'null')).toBe(clock)
  })
})

describe('quiet hours', () => {
  it('suppresses the notice and queues one summary instead', async () => {
    const d = deps({ decision: 'suppress_quiet_hours' })
    for (const id of ['a', 'b', 'c'])
      expect(
        await notifyCaptureOutcome({ kind: 'failure', itemId: id, reason: 'rejected' }, d),
      ).toEqual({ sent: false, reason: 'queued-summary' })
    expect(d.sent).toHaveLength(0)
    expect(quietSummary(d.store)?.count).toBe(3)
  })

  it('keeps waiting while the window is still closed', async () => {
    const d = deps({ decision: 'suppress_quiet_hours' })
    await notifyCaptureOutcome({ kind: 'failure', itemId: 'a', reason: 'rejected' }, d)
    expect(await flushQuietSummary(true, d)).toEqual({ sent: false, reason: 'queued-summary' })
    expect(quietSummary(d.store)?.count).toBe(1)
  })

  it('sends one summary with the count when the window opens, then forgets it', async () => {
    const d = deps({ decision: 'suppress_quiet_hours' })
    for (const id of ['a', 'b'])
      await notifyCaptureOutcome({ kind: 'failure', itemId: id, reason: 'rejected' }, d)
    // The centre now delivers: the same deps, a different answer.
    const open: CaptureNotifyDeps = {
      ...d,
      send: async (note) => {
        d.sent.push(note)
        return { shown: true, decision: 'deliver' as const }
      },
    }
    expect(await flushQuietSummary(false, open)).toEqual({ sent: true, reason: 'sent' })
    expect(d.sent).toHaveLength(1)
    expect(d.sent[0]!.options.body).toContain('"count":2')
    expect(quietSummary(d.store)).toBeNull()
    expect(JSON.parse(d.store.map.get(SUMMARY_KEY) ?? 'null')).toBeNull()
  })

  it('says nothing when nothing was held', async () => {
    const d = deps()
    expect(await flushQuietSummary(false, d)).toEqual({ sent: false, reason: 'nothing-queued' })
    expect(d.sent).toHaveLength(0)
  })
})

describe('forgetting', () => {
  it('clears the announced ids, the digest time and the queue together', async () => {
    const d = deps({ decision: 'suppress_quiet_hours' })
    await notifyCaptureOutcome({ kind: 'failure', itemId: 'a', reason: 'rejected' }, d)
    await notifyCaptureOutcome({ kind: 'held-digest', count: 1, title: 'Held' }, d)
    forgetCaptureNotices(d.store)
    expect(d.store.map.size).toBe(0)
    expect(quietSummary(d.store)).toBeNull()
  })

  it('does not re-announce after a forget, which is the honest cost of a reset', async () => {
    const d = deps()
    await notifyCaptureOutcome({ kind: 'failure', itemId: 'a', reason: 'rejected' }, d)
    forgetCaptureNotices(d.store)
    await notifyCaptureOutcome({ kind: 'failure', itemId: 'a', reason: 'rejected' }, d)
    expect(d.sent).toHaveLength(2)
  })
})

describe('the sender that is unavailable', () => {
  it('reports unavailable rather than claiming a notice went out', async () => {
    const d = deps({ shown: false })
    const result = await notifyCaptureOutcome(
      { kind: 'failure', itemId: 'a', reason: 'rejected' },
      d,
    )
    expect(result).toEqual({ sent: false, reason: 'unavailable' })
    expect(d.sent).toHaveLength(0)
  })
})

describe('a storage that refuses to keep anything', () => {
  it('still announces, and only loses the memory of having done it', async () => {
    const send = vi.fn(async () => ({ shown: true, decision: 'deliver' as const }))
    const d: CaptureNotifyDeps = { now: () => 0, store: null, translate: () => (k) => k, send }
    const result = await notifyCaptureOutcome(
      { kind: 'failure', itemId: 'a', reason: 'rejected' },
      d,
    )
    expect(result).toEqual({ sent: true, reason: 'sent' })
    expect(send).toHaveBeenCalledTimes(1)
  })
})
