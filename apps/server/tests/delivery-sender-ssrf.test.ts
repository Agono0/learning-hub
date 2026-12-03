/**
 * The automation/webhook delivery sender must be pinned at connect time, not just string-checked.
 *
 * These tests drive the sender with a resolver that answers with a private address, which is the
 * case the host policy cannot see. A test over the validator would prove the part that already
 * worked; the gap was that the send used the global fetch.
 */
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, expect, it } from 'vitest'
import { createFetchSender } from '../src/delivery-sender'

const delivery = (url: string) => ({
  url,
  headers: { 'content-type': 'application/json' },
  body: '{}',
  timeoutMs: 2_000,
})

describe('a hostname that resolves to a private address is refused at delivery time', () => {
  it.each([
    ['metadata', '169.254.169.254', 4],
    ['loopback', '127.0.0.1', 4],
    ['v6 loopback', '::1', 6],
    ['v6 unique-local', 'fd00::1', 6],
    ['v6-mapped loopback', '::ffff:127.0.0.1', 6],
  ])('%s', async (_name, address, family) => {
    const send = createFetchSender({ resolve: async () => [{ address, family }] })
    const result = await send(delivery('https://hooks.example.com/deliver'))
    expect(result.error).toBe('blocked')
    expect(result.status).toBeUndefined()
  })

  it('refuses a mixed public/private answer rather than taking the public one', async () => {
    const send = createFetchSender({
      resolve: async () => [
        { address: '8.8.8.8', family: 4 },
        { address: '169.254.169.254', family: 4 },
      ],
    })
    expect((await send(delivery('https://hooks.example.com/deliver'))).error).toBe('blocked')
  })

  it('refuses private literals without consulting DNS', async () => {
    let resolved = 0
    const send = createFetchSender({
      resolve: async () => {
        resolved += 1
        return [{ address: '8.8.8.8', family: 4 }]
      },
    })
    for (const url of ['http://127.0.0.1/deliver', 'http://[::1]/deliver']) {
      expect((await send(delivery(url))).error).toBe('blocked')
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
      const send = createFetchSender({
        resolve: async () => [{ address: '127.0.0.1', family: 4 }],
        isAllowedAddress: () => true,
      })
      const result = await send(delivery(`http://hooks.example.com:${port}/deliver`))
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
      const send = createFetchSender({
        resolve: async () => [{ address: '127.0.0.1', family: 4 }],
        isAllowedAddress: () => true,
      })
      const result = await send(delivery(`http://hooks.example.com:${port}/deliver`))
      expect(result.status).toBe(202)
      expect(seen).toEqual([{ method: 'POST', body: '{}' }])
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })
})
