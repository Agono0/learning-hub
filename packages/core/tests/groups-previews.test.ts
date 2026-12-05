/** Links and previews: the host check, no cookies, filtered text, and a stated cache period (SOC-1707). */
import { describe, expect, it, vi } from 'vitest'
import {
  PREVIEW_TTL_MS,
  firstLink,
  linkPreview,
  linksIn,
  previewCard,
  previewIsFresh,
  previewRequest,
  type PreviewFetcher,
} from '@learning-hub/core/groups'

const page = (title: string, description = '') =>
  `<html><head><title>${title}</title><meta name="description" content="${description}"></head></html>`

const fetcherReturning = (body: string, status = 200) => {
  const calls: string[] = []
  const fetcher: PreviewFetcher = async (request) => {
    calls.push(request.url)
    return { status, body }
  }
  return { fetcher, calls }
}

describe('finding the link', () => {
  it('takes the first link and leaves the rest of the message alone', () => {
    expect(firstLink('look at https://example.com/a and https://example.com/b')).toBe(
      'https://example.com/a',
    )
    expect(firstLink('no link here')).toBeNull()
  })

  it('lists each link once', () => {
    expect(linksIn('https://a.example.com https://a.example.com https://b.example.com')).toEqual([
      'https://a.example.com',
      'https://b.example.com',
    ])
  })
})

describe('a host that fails the check', () => {
  it('gets a plain link and no fetch at all', async () => {
    const fetcher = vi.fn<PreviewFetcher>()
    const preview = await linkPreview('http://127.0.0.1/secret', fetcher)
    expect(fetcher).not.toHaveBeenCalled()
    expect(preview.state).toBe('refused')
    expect(preview.refusal).toBe('host_refused')
    expect(preview.title).toBe('')
    expect(preview.fetchedAt).toBeNull()
  })

  it('refuses a private address and an internal name', async () => {
    const fetcher = vi.fn<PreviewFetcher>()
    for (const url of ['http://10.0.0.4/x', 'http://wiki.internal/x', 'http://printer.local/x']) {
      const preview = await linkPreview(url, fetcher)
      expect(preview.refusal).toBe('host_refused')
    }
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('refuses something that is not a URL without trying', async () => {
    const fetcher = vi.fn<PreviewFetcher>()
    expect((await linkPreview('not a url', fetcher)).refusal).toBe('not_a_link')
    expect(fetcher).not.toHaveBeenCalled()
  })
})

describe('the fetch itself', () => {
  it('carries no cookies, no referrer and nothing about the reader', () => {
    const request = previewRequest(new URL('https://example.com/a'))
    expect(request.headers).toEqual({})
    expect(request.redirect).toBe('manual')
    expect(JSON.stringify(request)).not.toMatch(/cookie|referer|authorization/i)
  })

  it('builds a card from the page it fetched', async () => {
    const { fetcher } = fetcherReturning(page('A useful page', 'What it is about'))
    const preview = await linkPreview(
      'https://example.com/a',
      fetcher,
      new Date('2026-12-02T10:00:00Z'),
    )
    expect(preview.state).toBe('ready')
    expect(preview.title).toBe('A useful page')
    expect(preview.description).toBe('What it is about')
    expect(preview.host).toBe('example.com')
    expect(preview.fetchedAt).toBe('2026-12-02T10:00:00.000Z')
  })

  it('falls back to the host when a page has no title', async () => {
    const { fetcher } = fetcherReturning('<html></html>')
    const preview = await linkPreview('https://example.com/a', fetcher)
    expect(preview.title).toBe('example.com')
  })

  it('records a failed fetch as a refusal with no card', async () => {
    const fetcher: PreviewFetcher = async () => {
      throw new Error('offline')
    }
    const preview = await linkPreview('https://example.com/a', fetcher)
    expect(preview.state).toBe('refused')
    expect(preview.refusal).toBe('fetch_failed')
  })

  it('walks redirects only up to the stated number of hops', async () => {
    let hops = 0
    const fetcher: PreviewFetcher = async () => {
      hops += 1
      return { status: 302, location: 'https://example.com/again' }
    }
    const preview = await linkPreview('https://example.com/a', fetcher)
    expect(preview.refusal).toBe('too_many_redirects')
    expect(hops).toBe(4)
  })
})

describe('the preview text', () => {
  it('is filtered before it is stored, and says that it was', async () => {
    const { fetcher } = fetcherReturning(page('Free spam for everyone'))
    const preview = await linkPreview('https://example.com/a', fetcher)
    expect(preview.filtered).toBe(true)
    expect(preview.title).not.toContain('spam')
  })
})

describe('the cache period', () => {
  it('uses a stored preview inside 24 hours and fetches again after it', async () => {
    const { fetcher } = fetcherReturning(page('A page'))
    const at = new Date('2026-12-02T10:00:00Z')
    const preview = await linkPreview('https://example.com/a', fetcher, at)
    expect(previewIsFresh(preview, new Date(at.getTime() + PREVIEW_TTL_MS - 1000))).toBe(true)
    expect(previewIsFresh(preview, new Date(at.getTime() + PREVIEW_TTL_MS + 1000))).toBe(false)
  })

  it('never treats a refused link as fresh', async () => {
    const preview = await linkPreview('http://127.0.0.1/x', vi.fn<PreviewFetcher>())
    expect(previewIsFresh(preview, new Date())).toBe(false)
  })
})

describe('the card to show', () => {
  it('shows a ready, fresh preview', async () => {
    const { fetcher } = fetcherReturning(page('A page'))
    const at = new Date('2026-12-02T10:00:00Z')
    const preview = await linkPreview('https://example.com/a', fetcher, at)
    const card = previewCard(preview, { now: at })
    expect('kind' in card).toBe(false)
  })

  it('shows the plain link with its full host when the preview is stale', async () => {
    const { fetcher } = fetcherReturning(page('A page'))
    const at = new Date('2026-12-02T10:00:00Z')
    const preview = await linkPreview('https://example.com/a', fetcher, at)
    const card = previewCard(preview, { now: new Date(at.getTime() + PREVIEW_TTL_MS + 1) })
    expect('kind' in card).toBe(false)
    if ('kind' in card) return
    expect(card.state).toBe('pending')
    expect(card.host).toBe('example.com')
    expect(card.url).toBe('https://example.com/a')
  })

  it('renders a link to our own share route as a share card', async () => {
    const { fetcher } = fetcherReturning(page('A shared deck'))
    const preview = await linkPreview('https://app.example.com/s/abc', fetcher)
    const card = previewCard(preview, { channelTitle: 'Bridge club' })
    expect('kind' in card && card.kind).toBe('share')
    if (!('kind' in card)) return
    expect(card.channelTitle).toBe('Bridge club')
  })
})
