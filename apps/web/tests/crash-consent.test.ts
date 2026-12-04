/**
 * The crash screen's rules at the app edge (REL-2501..REL-2505): `review` sends nothing until the
 * person presses Send, `off` sends nothing at all, `automatic` sends, and a background error with no
 * screen to ask on is never sent in `review`.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

let mode = 'review'
vi.mock('../src/lib/settings-store', () => ({
  readStoredSetting: () => mode,
}))

import {
  dismissPendingCrash,
  pendingCrash,
  reportCrash,
  sendPendingCrash,
} from '../src/lib/telemetry'
import { setRemoteFetch } from '../src/server/net'

const calls: unknown[] = []

beforeEach(() => {
  calls.length = 0
  dismissPendingCrash()
  setRemoteFetch(async (_url, init) => {
    calls.push(init?.body)
    return new Response(JSON.stringify({ ok: true, fingerprint: 'abc123' }), { status: 200 })
  })
})

describe('reportCrash', () => {
  it('review: parks the crash for the screen and sends nothing', async () => {
    mode = 'review'
    await reportCrash(new Error('boom review'), { component: 'X' }, { ask: true })
    expect(pendingCrash()?.input.errorMessage).toBe('boom review')
    expect(calls).toHaveLength(0)
  })

  it('review: a background error with no screen is dropped', async () => {
    mode = 'review'
    await reportCrash(new Error('boom background'), { component: 'window.onerror' })
    expect(pendingCrash()).toBeNull()
    expect(calls).toHaveLength(0)
  })

  it('off: nothing is parked and nothing is sent', async () => {
    mode = 'off'
    await reportCrash(new Error('boom off'), { component: 'X' }, { ask: true })
    expect(pendingCrash()).toBeNull()
    expect(calls).toHaveLength(0)
  })

  it('review: Send posts the allow-listed report once, Not now posts nothing', async () => {
    mode = 'review'
    await reportCrash(new Error('boom send'), { component: 'Y' }, { ask: true })
    expect(await sendPendingCrash()).toBe('sent')
    expect(calls).toHaveLength(1)
    expect(pendingCrash()).toBeNull()

    await reportCrash(new Error('boom later'), { component: 'Y' }, { ask: true })
    dismissPendingCrash()
    expect(calls).toHaveLength(1)
  })

  it('review: the same crash is asked about once', async () => {
    mode = 'review'
    await reportCrash(new Error('boom once'), { component: 'Z' }, { ask: true })
    dismissPendingCrash()
    await reportCrash(new Error('boom once'), { component: 'Z' }, { ask: true })
    expect(pendingCrash()).toBeNull()
  })
})
