/**
 * The preview host guard on addresses (SOC-1707): a name that passes the string check and then answers
 * with a private, loopback, link-local or metadata address is refused before any request, and the check
 * runs again on every redirect hop.
 */
import { describe, expect, it } from 'vitest'
import {
  addressesRefused,
  linkPreview,
  type PreviewFetcher,
  type PreviewHostResolver,
} from '../src/groups/previews'

const resolver =
  (answers: Record<string, string[]>): PreviewHostResolver =>
  async (hostname) => {
    const found = answers[hostname]
    if (!found) throw new Error('nxdomain')
    return found
  }

const fetcher = (calls: string[], status = 200, body = '<title>Fine</title>') => {
  const spy: PreviewFetcher = async (request) => {
    calls.push(request.url)
    return { status, body }
  }
  return spy
}

describe('addressesRefused', () => {
  it('refuses the cloud metadata address and says why', () => {
    expect(addressesRefused(['169.254.169.254'])).toBe('link-local')
  })

  it('refuses loopback, private and unique-local answers', () => {
    expect(addressesRefused(['127.0.0.1'])).toBe('loopback')
    expect(addressesRefused(['10.1.2.3'])).toBe('private')
    expect(addressesRefused(['192.168.0.10'])).toBe('private')
    expect(addressesRefused(['::1'])).toBe('loopback')
    expect(addressesRefused(['fd00::1'])).toBe('private')
  })

  it('allows a public answer and ignores names that are not addresses', () => {
    expect(addressesRefused(['93.184.216.34'])).toBeNull()
    expect(addressesRefused([])).toBeNull()
  })
})

describe('linkPreview with a resolver', () => {
  it('refuses a name that answers with a private address, without making a request', async () => {
    const calls: string[] = []
    const preview = await linkPreview(
      'https://intranet.example/page',
      fetcher(calls),
      new Date('2026-12-02T00:00:00Z'),
      { resolveHost: resolver({ 'intranet.example': ['10.0.0.5'] }) },
    )
    expect(preview.state).toBe('refused')
    expect(preview.refusal).toBe('private_host')
    expect(calls).toHaveLength(0)
  })

  it('refuses a name that answers with the metadata address', async () => {
    const calls: string[] = []
    const preview = await linkPreview(
      'https://metadata.example/latest/meta-data',
      fetcher(calls),
      new Date('2026-12-02T00:00:00Z'),
      { resolveHost: resolver({ 'metadata.example': ['169.254.169.254'] }) },
    )
    expect(preview.refusal).toBe('private_host')
    expect(calls).toHaveLength(0)
  })

  it('refuses a name that answers with both a public and a private address', async () => {
    const calls: string[] = []
    const preview = await linkPreview(
      'https://mixed.example/page',
      fetcher(calls),
      new Date('2026-12-02T00:00:00Z'),
      { resolveHost: resolver({ 'mixed.example': ['93.184.216.34', '127.0.0.1'] }) },
    )
    expect(preview.refusal).toBe('private_host')
    expect(calls).toHaveLength(0)
  })

  it('previews a name that answers publicly', async () => {
    const calls: string[] = []
    const preview = await linkPreview(
      'https://public.example/page',
      fetcher(calls),
      new Date('2026-12-02T00:00:00Z'),
      { resolveHost: resolver({ 'public.example': ['93.184.216.34'] }) },
    )
    expect(preview.state).toBe('ready')
    expect(calls).toHaveLength(1)
  })

  it('re-resolves the next hop and refuses a redirect that answers privately', async () => {
    const calls: string[] = []
    const redirecting: PreviewFetcher = async (request) => {
      calls.push(request.url)
      return { status: 302, location: 'https://private.example/inside' }
    }
    const preview = await linkPreview(
      'https://public.example/page',
      redirecting,
      new Date('2026-12-02T00:00:00Z'),
      {
        resolveHost: resolver({
          'public.example': ['93.184.216.34'],
          'private.example': ['192.168.1.10'],
        }),
      },
    )
    expect(preview.refusal).toBe('private_host')
    expect(calls).toEqual(['https://public.example/page'])
  })

  it('reports a name that does not resolve as a failed fetch, not as a preview', async () => {
    const calls: string[] = []
    const preview = await linkPreview(
      'https://nxdomain.example/page',
      fetcher(calls),
      new Date('2026-12-02T00:00:00Z'),
      { resolveHost: resolver({}) },
    )
    expect(preview.state).toBe('refused')
    expect(preview.refusal).toBe('fetch_failed')
    expect(calls).toHaveLength(0)
  })
})
