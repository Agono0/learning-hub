/**
 * The preview fetch (SOC-1707): the lookup refuses a host whose answer is not public and connects to the
 * address it validated, the request carries no cookies or referrer and follows no redirect, the body is
 * capped by bytes actually read, and a host that never answers is a link with no preview.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { createServer, type Server } from 'node:http'
import { makePreviewFetcher, previewLookup } from '../src/server/social/link-preview'

const request = {
  url: 'http://example.test/page',
  headers: { accept: 'text/html' },
  redirect: 'manual' as const,
  maxRedirectHops: 3,
}

/** A lookup that reaches the test server, so the transport is exercised without the DNS guard. */
const loopbackLookup = (
  _hostname: string,
  _options: unknown,
  callback: (error: null, address: string, family: number) => void,
) => callback(null, '127.0.0.1', 4)

let server: Server | null = null

afterEach(async () => {
  if (server) {
    // A test that leaves a connection open would make close() wait forever.
    server.closeAllConnections()
    await new Promise<void>((resolve) => server!.close(() => resolve()))
    server = null
  }
})

async function listen(handler: Parameters<typeof createServer>[1]): Promise<string> {
  server = createServer(handler)
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', () => resolve()))
  const address = server!.address()
  if (!address || typeof address === 'string') throw new Error('no port')
  return `http://127.0.0.1:${address.port}`
}

describe('previewLookup', () => {
  const lookupWith = (answers: string[]) => {
    const lookupFn = previewLookup(async () => answers)
    return (hostname: string) =>
      new Promise<{
        error: NodeJS.ErrnoException | null
        address?: string | { address: string; family: number }[]
        family?: number
      }>(
        (resolve) =>
          lookupFn(hostname, {}, (error, address, family) => resolve({ error, address, family })),
      )
  }

  it('hands the socket the address it validated', async () => {
    const result = await lookupWith(['93.184.216.34'])('public.example')
    expect(result.error).toBeNull()
    expect(result.address).toBe('93.184.216.34')
  })

  it('refuses a name that answers with a private address', async () => {
    expect((await lookupWith(['10.0.0.5'])('intranet.example')).error?.code).toBe('EHOSTREFUSED')
  })

  it('refuses a name that answers with the metadata address', async () => {
    expect((await lookupWith(['169.254.169.254'])('metadata.example')).error?.code).toBe(
      'EHOSTREFUSED',
    )
  })

  it('refuses a name that answers with a public and a private address', async () => {
    expect((await lookupWith(['93.184.216.34', '127.0.0.1'])('mixed.example')).error?.code).toBe(
      'EHOSTREFUSED',
    )
  })

  it('refuses a name that answers with nothing, and one that does not resolve', async () => {
    expect((await lookupWith([])('empty.example')).error?.code).toBe('EHOSTREFUSED')
    const failing = previewLookup(async () => {
      throw new Error('nxdomain')
    })
    const error = await new Promise<NodeJS.ErrnoException | null>((resolve) =>
      failing('nx.example', {}, (err) => resolve(err)),
    )
    expect(error?.code).toBe('EHOSTREFUSED')
  })

  it('refuses localhost through the real resolver', async () => {
    const error = await new Promise<NodeJS.ErrnoException | null>((resolve) =>
      previewLookup()('localhost', {}, (err) => resolve(err)),
    )
    expect(error?.code).toBe('EHOSTREFUSED')
  })
})

describe('makePreviewFetcher', () => {
  it('sends no cookies and no referrer', async () => {
    let seen: Record<string, unknown> = {}
    const base = await listen((req, res) => {
      seen = req.headers
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end('<title>Fine</title>')
    })
    const fetcher = makePreviewFetcher({ lookup: loopbackLookup })
    const result = await fetcher({ ...request, url: `${base}/page` })
    expect(result.status).toBe(200)
    expect(result.body).toContain('<title>Fine</title>')
    expect(seen.cookie).toBeUndefined()
    expect(seen.referer).toBeUndefined()
  })

  it('caps the body at the bytes it reads, not at a declared length', async () => {
    const chunk = Buffer.alloc(64_000, 'a')
    const base = await listen((_req, res) => {
      res.writeHead(200, { 'content-type': 'text/html' })
      for (let n = 0; n < 20; n += 1) res.write(chunk)
      res.end()
    })
    const fetcher = makePreviewFetcher({ lookup: loopbackLookup })
    const result = await fetcher({ ...request, url: `${base}/big` })
    expect((result.body ?? '').length).toBeLessThanOrEqual(200_000)
    expect((result.body ?? '').length).toBeGreaterThan(190_000)
  })

  it('reports a redirect with its location and follows nothing', async () => {
    const base = await listen((_req, res) => {
      res.writeHead(302, { location: 'https://elsewhere.example/' })
      res.end()
    })
    const fetcher = makePreviewFetcher({ lookup: loopbackLookup })
    const result = await fetcher({ ...request, url: `${base}/moved` })
    expect(result).toMatchObject({ status: 302, location: 'https://elsewhere.example/' })
    expect(result.body).toBeUndefined()
  })
})
