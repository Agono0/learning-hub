/**
 * Every sender that delivers to a stored destination must go through the address-pinned transport,
 * and must refuse rather than fall back to the global `fetch` when boot registered nothing (#2752).
 *
 * The site-event sender already worked this way and has its own test (`sites-events-ssrf.test.ts`).
 * Five others did not: the hook receiver, the webhook management events, the inbound test button,
 * the workspace access event, and the weekly digest. Each one held a stored URL and posted with the
 * global `fetch`, so the host policy's string check was the only guard and nothing checked what the
 * name resolved to. These tests drive the senders themselves.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { hookSender } from '../src/server/handlers/hooks/[pathToken]/route'
import { manageEventSender } from '../src/server/handlers/webhooks/manage-events'
import { inboundTestSender } from '../src/server/handlers/webhooks/inbound/[id]/test/route'
import { accessEventSender } from '../src/server/handlers/workspace/access/events'
import { attemptDelivery } from '../src/server/platform/digest-run'
import { setPinnedSender } from '../src/server/pinned-sender'
import { createPinnedNodePost } from '../src/server/pinned-fetch-node'

const delivery = (url: string) => ({
  url,
  headers: { 'content-type': 'application/json' },
  body: '{}',
  timeoutMs: 500,
})

afterEach(() => {
  setPinnedSender(null)
  vi.restoreAllMocks()
})

const senders = [
  ['hook receiver', hookSender],
  ['webhook management events', manageEventSender],
  ['inbound test button', inboundTestSender],
  ['workspace access event', accessEventSender],
] as const

describe('with nothing registered, no sender falls back to the global fetch', () => {
  it.each(senders)('%s refuses the delivery', async (_name, sender) => {
    const globalFetch = vi.spyOn(globalThis, 'fetch')
    const result = await sender(delivery('https://hooks.example.com/deliver'))
    expect(result.error).toBe('blocked')
    expect(result.status).toBeUndefined()
    expect(globalFetch).not.toHaveBeenCalled()
  })

  it('the weekly digest refuses it too', async () => {
    const globalFetch = vi.spyOn(globalThis, 'fetch')
    const result = await attemptDelivery('https://subscriber.example.com/digest')
    expect(result.error).toBe('blocked')
    expect(result.status).toBeUndefined()
    expect(globalFetch).not.toHaveBeenCalled()
  })
})

describe('a name that resolves to a private address is refused at delivery time', () => {
  it.each([
    ['hook receiver', hookSender],
    ['webhook management events', manageEventSender],
    ['inbound test button', inboundTestSender],
    ['workspace access event', accessEventSender],
  ] as const)('%s', async (_name, sender) => {
    setPinnedSender(
      createPinnedNodePost({ resolve: async () => [{ address: '169.254.169.254', family: 4 }] }),
    )
    const result = await sender(delivery('https://hooks.example.com/deliver'))
    expect(result.error).toBe('blocked')
    expect(result.status).toBeUndefined()
  })

  it('the weekly digest', async () => {
    setPinnedSender(
      createPinnedNodePost({ resolve: async () => [{ address: '127.0.0.1', family: 4 }] }),
    )
    const result = await attemptDelivery('https://subscriber.example.com/digest')
    expect(result.error).toBe('blocked')
    expect(result.status).toBeUndefined()
  })
})
