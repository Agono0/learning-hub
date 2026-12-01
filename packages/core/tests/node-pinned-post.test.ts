/**
 * The pinned POST transport that webhook and site-event deliveries use. Same resolver and same
 * refusal as the fetch wrapper, but it accepts a body, which a delivery needs.
 *
 * These tests exercise the transport, not a validator: every refusal below is decided at connect
 * time by the resolver answer or the literal check, with no network reachable from the test.
 */
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, expect, it } from 'vitest'
import { createPinnedNodePost } from '../src/node/pinned-fetch'

describe('refusals at connect time', () => {
  it.each([
    ['metadata', '169.254.169.254', 4],
    ['loopback', '127.0.0.1', 4],
    ['v6 loopback', '::1', 6],
    ['v6 unique-local', 'fd00::1', 6],
    ['v6-mapped loopback', '::ffff:127.0.0.1', 6],
  ])('refuses a hostname that resolves to the %s address', async (_name, address, family) => {
    const post = createPinnedNodePost({ resolve: async () => [{ address, family }] })
    await expect(
      post('https://hooks.example.com/deliver', { method: 'POST', body: '{}' }),
    ).rejects.toThrow('private or local')
  })

  it('refuses a mixed public/private answer instead of taking the public one', async () => {
    const post = createPinnedNodePost({
      resolve: async () => [
        { address: '8.8.8.8', family: 4 },
        { address: '169.254.169.254', family: 4 },
      ],
    })
    await expect(post('https://hooks.example.com/deliver', { body: '{}' })).rejects.toThrow(
      'private or local',
    )
  })

  it.each(['http://127.0.0.1/deliver', 'http://[::1]/deliver', 'http://169.254.169.254/latest'])(
    'refuses the private literal %s without consulting DNS',
    async (url) => {
      let resolved = 0
      const post = createPinnedNodePost({
        resolve: async () => {
          resolved += 1
          return [{ address: '8.8.8.8', family: 4 }]
        },
      })
      await expect(post(url, { body: '{}' })).rejects.toThrow('private or local')
      expect(resolved).toBe(0)
    },
  )
})

describe('a delivery is posted to the address that was checked', () => {
  it('sends the body and returns the status', async () => {
    const seen: { method?: string; body: string }[] = []
    const server = createServer((req, res) => {
      let body = ''
      req.on('data', (chunk) => (body += String(chunk)))
      req.on('end', () => {
        seen.push({ method: req.method, body })
        res.writeHead(202)
        res.end('accepted')
      })
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const port = (server.address() as AddressInfo).port
      const post = createPinnedNodePost({
        resolve: async () => [{ address: '127.0.0.1', family: 4 }],
        isAllowedAddress: () => true,
      })
      const res = await post(`http://hooks.example.com:${port}/deliver`, {
        method: 'POST',
        body: '{"event":"site.published"}',
      })
      expect(res.status).toBe(202)
      expect(seen).toEqual([{ method: 'POST', body: '{"event":"site.published"}' }])
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })

  it('returns a redirect without following it, so the target is never fetched', async () => {
    const hits: string[] = []
    const target = createServer((req, res) => {
      hits.push(String(req.url))
      res.writeHead(200)
      res.end('should never be reached')
    })
    await new Promise<void>((resolve) => target.listen(0, '127.0.0.1', resolve))
    const targetPort = (target.address() as AddressInfo).port
    const redirector = createServer((req, res) => {
      hits.push(String(req.url))
      res.writeHead(302, { location: `http://169.254.169.254:${targetPort}/latest` })
      res.end()
    })
    await new Promise<void>((resolve) => redirector.listen(0, '127.0.0.1', resolve))
    try {
      const port = (redirector.address() as AddressInfo).port
      const post = createPinnedNodePost({
        resolve: async () => [{ address: '127.0.0.1', family: 4 }],
        isAllowedAddress: () => true,
      })
      const res = await post(`http://hooks.example.com:${port}/deliver`, { body: '{}' })
      expect(res.status).toBe(302)
      expect(hits).toEqual(['/deliver'])
    } finally {
      await new Promise<void>((resolve) => redirector.close(() => resolve()))
      await new Promise<void>((resolve) => target.close(() => resolve()))
    }
  })
})
