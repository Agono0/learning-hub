import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, expect, it } from 'vitest'
import { createPinnedLookup, createPinnedNodeFetch } from '../src/node/pinned-fetch'

describe('shared Node address pin', () => {
  it.each([
    '10.0.0.1',
    '127.0.0.1',
    '169.254.1.1',
    '172.16.0.1',
    '100.64.0.1',
    '::1',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
  ])('refuses DNS answer %s', async (address) => {
    const lookup = createPinnedLookup({
      resolve: async () => [{ address, family: address.includes(':') ? 6 : 4 }],
    })
    const error = await new Promise<Error | null>((resolve) =>
      lookup('public.example', {}, (err) => resolve(err)),
    )
    expect(error?.name).toBe('AddressRefusedError')
  })
  it('refuses a mixed public/private DNS answer rather than selecting the public one', async () => {
    const lookup = createPinnedLookup({
      resolve: async () => [
        { address: '8.8.8.8', family: 4 },
        { address: '10.0.0.1', family: 4 },
      ],
    })
    expect(
      await new Promise((resolve) => lookup('public.example', {}, (err) => resolve(err?.name))),
    ).toBe('AddressRefusedError')
  })
  it('returns redirects without following and supports streamed socket cancellation', async () => {
    const server = createServer((req, res) => {
      if (req.url === '/redirect') {
        res.writeHead(302, { location: 'http://10.0.0.1/' })
        res.end()
        return
      }
      res.writeHead(200)
      res.write('first')
      const timer = setInterval(() => res.write('next'), 5)
      res.on('close', () => clearInterval(timer))
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const port = (server.address() as AddressInfo).port
      const fetch = createPinnedNodeFetch({
        resolve: async () => [{ address: '127.0.0.1', family: 4 }],
        isAllowedAddress: () => true,
      })
      const redirect = await fetch(`http://test.example:${port}/redirect`)
      expect(redirect.status).toBe(302)
      const response = await fetch(`http://test.example:${port}/stream`)
      const reader = response.body!.getReader()
      expect((await reader.read()).done).toBe(false)
      await reader.cancel()
      await expect(fetch(`http://test.example:${port}/`, { method: 'POST' })).rejects.toThrow(
        'GET and HEAD',
      )
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })
})
