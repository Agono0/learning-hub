/**
 * The webhook and site-event sender must be pinned at connect time, not just string-checked.
 *
 * These tests drive the sender itself, with the address-pinned transport registered the way boot
 * registers it, and a resolver that answers with a private address. A test over `checkHostUrl`
 * would prove the part that already worked; the gap was that the send used the global fetch.
 */
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { siteEventSender } from '../src/server/handlers/sites/events'
import { inboundWebhookSender } from '../src/server/handlers/hooks/[pathToken]/route'
import { webhookManageEventSender } from '../src/server/handlers/webhooks/manage-events'
import { inboundTestEventSender } from '../src/server/handlers/webhooks/inbound/[id]/test/route'
import { accessChangedSender } from '../src/server/handlers/workspace/access/events'
import { attemptDigestDelivery } from '../src/server/platform/digest-run'
import { getPinnedSender, setPinnedSender } from '../src/server/pinned-sender'
import { createPinnedNodePost } from '../src/server/pinned-fetch-node'

const delivery = (url: string) => ({
  url,
  headers: { 'content-type': 'application/json' },
  body: '{}',
  timeoutMs: 2_000,
})

afterEach(() => setPinnedSender(null))

const inboundDelivery = {
  url: 'https://hooks.example.com/deliver',
  headers: { 'content-type': 'application/json' },
  body: '{}',
  timeoutMs: 2_000,
}

describe('with nothing registered the send is refused, not sent with global fetch', () => {
  it('reports blocked', async () => {
    expect(getPinnedSender()).toBeNull()
    const result = await siteEventSender(delivery('https://hooks.example.com/deliver'))
    expect(result).toEqual({ error: 'blocked', durationMs: expect.any(Number) })
    expect(await inboundWebhookSender(inboundDelivery)).toEqual({
      error: 'blocked',
      durationMs: expect.any(Number),
    })
    for (const sender of [webhookManageEventSender, inboundTestEventSender, accessChangedSender]) {
      expect(await sender(inboundDelivery)).toEqual({
        error: 'blocked',
        durationMs: expect.any(Number),
      })
    }
    expect(await attemptDigestDelivery('https://hooks.example.com/deliver')).toEqual({
      error: expect.any(Error),
    })
  })
})

describe('a hostname that resolves to a private address is refused at delivery time', () => {
  it.each([
    ['metadata', '169.254.169.254', 4],
    ['loopback', '127.0.0.1', 4],
    ['v6 loopback', '::1', 6],
    ['v6 unique-local', 'fd00::1', 6],
  ])('%s', async (_name, address, family) => {
    setPinnedSender(createPinnedNodePost({ resolve: async () => [{ address, family }] }))
    const result = await siteEventSender(delivery('https://hooks.example.com/deliver'))
    expect(result.error).toBe('blocked')
    expect(result.status).toBeUndefined()
    expect((await inboundWebhookSender(inboundDelivery)).error).toBe('blocked')
    for (const sender of [webhookManageEventSender, inboundTestEventSender, accessChangedSender]) {
      expect((await sender(inboundDelivery)).error).toBe('blocked')
    }
    expect(
      (await attemptDigestDelivery('https://hooks.example.com/deliver')).status,
    ).toBeUndefined()
  })

  it('refuses private literals without consulting DNS', async () => {
    let resolved = 0
    setPinnedSender(
      createPinnedNodePost({
        resolve: async () => {
          resolved += 1
          return [{ address: '8.8.8.8', family: 4 }]
        },
      }),
    )
    for (const url of ['http://127.0.0.1/deliver', 'http://[::1]/deliver']) {
      const result = await siteEventSender(delivery(url))
      expect(result.error).toBe('blocked')
    }
    expect(resolved).toBe(0)
  })
})

describe('a redirect is returned, never followed into a private address', () => {
  it('reports the 302 and leaves the target untouched', async () => {
    let targetHits = 0
    const target = createServer((req, res) => {
      targetHits += 1
      res.writeHead(200)
      res.end()
    })
    await new Promise<void>((resolve) => target.listen(0, '127.0.0.1', resolve))
    const targetPort = (target.address() as AddressInfo).port
    const redirector = createServer((req, res) => {
      res.writeHead(302, { location: `http://127.0.0.1:${targetPort}/latest` })
      res.end()
    })
    await new Promise<void>((resolve) => redirector.listen(0, '127.0.0.1', resolve))
    try {
      const port = (redirector.address() as AddressInfo).port
      setPinnedSender(
        createPinnedNodePost({
          resolve: async () => [{ address: '127.0.0.1', family: 4 }],
          isAllowedAddress: () => true,
        }),
      )
      const result = await siteEventSender(delivery(`http://hooks.example.com:${port}/deliver`))
      expect(result.status).toBe(302)
      expect(targetHits).toBe(0)
    } finally {
      await new Promise<void>((resolve) => redirector.close(() => resolve()))
      await new Promise<void>((resolve) => target.close(() => resolve()))
    }
  })
})

describe('a public destination still delivers', () => {
  it('posts the body and returns the status', async () => {
    const seen: { method?: string; body: string }[] = []
    const server = createServer((req, res) => {
      let body = ''
      req.on('data', (chunk) => (body += String(chunk)))
      req.on('end', () => {
        seen.push({ method: req.method, body })
        res.writeHead(202)
        res.end()
      })
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const port = (server.address() as AddressInfo).port
      setPinnedSender(
        createPinnedNodePost({
          resolve: async () => [{ address: '127.0.0.1', family: 4 }],
          isAllowedAddress: () => true,
        }),
      )
      const result = await siteEventSender({
        url: `http://hooks.example.com:${port}/deliver`,
        headers: { 'content-type': 'application/json' },
        body: '{"event":"site.published"}',
        timeoutMs: 2_000,
      })
      expect(result.status).toBe(202)
      expect(
        await inboundWebhookSender({
          ...inboundDelivery,
          url: `http://hooks.example.com:${port}/inbound`,
        }),
      ).toMatchObject({ status: 202 })
      expect((await attemptDigestDelivery(`http://hooks.example.com:${port}/digest`)).status).toBe(
        202,
      )
      expect(seen).toEqual([
        { method: 'POST', body: '{"event":"site.published"}' },
        { method: 'POST', body: '{}' },
        { method: 'POST', body: '{"kind":"weekly-digest"}' },
      ])
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })
})

describe('every event sender in the class goes through the registered transport', () => {
  it('uses the registered sender for each one', async () => {
    const seen: string[] = []
    setPinnedSender(async (url) => {
      seen.push(url)
      return new Response(null, { status: 204 })
    })
    expect((await siteEventSender(inboundDelivery)).status).toBe(204)
    expect((await inboundWebhookSender(inboundDelivery)).status).toBe(204)
    for (const sender of [webhookManageEventSender, inboundTestEventSender, accessChangedSender]) {
      expect((await sender(inboundDelivery)).status).toBe(204)
    }
    expect(seen).toEqual(Array(5).fill(inboundDelivery.url))
  })
})
