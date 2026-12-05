/**
 * A deletion reminder and confirmation reach a device (spec 22.17, REL-1903 rule 6, REL-1905 rule 6).
 *
 * The sweep existed and the copy existed, and nothing carried the copy to anyone: a deletion that
 * runs and never tells you is half a promise. This proves the web host, which is the process that
 * serves the settings screen, actually sends: the reminder goes to every stored subscription through
 * core's delivery loop, a subscription the push service has forgotten is pruned, and a host with no
 * VAPID pair sends nothing rather than failing the sweep.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-delpush-')), 'push.db')

import { createDeletionPushNotifier, type PushTransport } from '../src/server/push'
import { stopDeletionSweep } from '../src/server/deletion-sweep'
import { reminderNotice } from '@learning-hub/core/deletion/notify'

const twoDevices = (): { transport: PushTransport; bodies: string[]; pruned: string[] } => {
  const bodies: string[] = []
  const pruned: string[] = []
  return {
    bodies,
    pruned,
    transport: {
      subscriptions: () => [
        { endpoint: 'https://push.example/a' },
        { endpoint: 'https://push.example/b' },
      ],
      send: async (_subscription, body) => {
        bodies.push(body)
      },
      prune: (endpoint) => {
        pruned.push(endpoint)
      },
    },
  }
}

afterEach(() => {
  stopDeletionSweep()
})

describe('the deletion push notifier', () => {
  it('sends the reminder to every stored subscription', async () => {
    const { transport, bodies } = twoDevices()
    const result = await createDeletionPushNotifier({ transport, env: {} })(
      reminderNotice({ scheduledFor: '2026-12-09T00:00:00.000Z' }),
    )
    expect(result).toEqual({ sent: 2, pruned: 0 })
    expect(bodies).toHaveLength(2)
    const payload = JSON.parse(bodies[0] ?? '{}') as Record<string, string>
    expect(payload.body).toContain('2026-12-09T00:00:00.000Z')
    expect(payload.url).toBe('/settings/account-deletion')
    expect(payload.tag).toBe('account-deletion')
  })

  it('prunes a subscription the push service has forgotten, and keeps the rest', async () => {
    const pruned: string[] = []
    const transport: PushTransport = {
      subscriptions: () => [
        { endpoint: 'https://push.example/gone' },
        { endpoint: 'https://push.example/live' },
      ],
      send: async (subscription) => {
        if (subscription.endpoint.endsWith('/gone'))
          throw Object.assign(new Error('gone'), { statusCode: 410 })
      },
      prune: (endpoint) => {
        pruned.push(endpoint)
      },
    }
    const result = await createDeletionPushNotifier({ transport, env: {} })(
      reminderNotice({ scheduledFor: '2026-12-09T00:00:00.000Z' }),
    )
    expect(result).toEqual({ sent: 1, pruned: 1 })
    expect(pruned).toEqual(['https://push.example/gone'])
  })

  it('sends nothing, and does not fail the sweep, when this process has no VAPID pair', async () => {
    const result = await createDeletionPushNotifier({ env: {} })(
      reminderNotice({ scheduledFor: '2026-12-09T00:00:00.000Z' }),
    )
    expect(result).toEqual({ sent: 0, pruned: 0 })
  })

  it('delivers a due reminder through the sweep a next-start-only deployment runs', async () => {
    vi.useFakeTimers()
    const { transport, bodies } = twoDevices()
    const { startDeletionSweep } = await import('../src/server/deletion-sweep')
    startDeletionSweep({
      intervalMs: 10,
      run: () => ({ completed: 0, failed: 0, paused: 0, counts: {}, outcomes: [] }),
      dueReminders: () => [{ scheduledFor: '2026-12-09T00:00:00.000Z' }],
      notifier: createDeletionPushNotifier({ transport, env: {} }),
    })
    await vi.advanceTimersByTimeAsync(10)
    stopDeletionSweep()
    vi.useRealTimers()
    expect(bodies).toHaveLength(2)
    expect(JSON.parse(bodies[0] ?? '{}').body).toContain('2026-12-09T00:00:00.000Z')
  })
})
