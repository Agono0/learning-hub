/**
 * Result links for shared search (spec 09 COL-125 rules 2-5, 7, 8).
 *
 * The rules that matter here are the ones a wrong answer leaks: a link may name a title only for a
 * reader whose access was revoked, never for one who never had access, and a removed block opens
 * the page instead of erroring.
 */
import { describe, expect, it } from 'vitest'
import {
  buildResultLink,
  parseResultLink,
  resolveResultLink,
  type ResultLinkEvidence,
} from '../src/search/result-link'

const readable: ResultLinkEvidence = {
  pageExists: true,
  blockExists: true,
  canReadNow: true,
  previouslyRead: false,
  workspaceAllowsRequest: true,
}

const params = (link: string) => new URL(`http://x${link}`).searchParams

describe('a link stores the query and the object, never a result', () => {
  it('round-trips a page link, Arabic query included', () => {
    const link = buildResultLink({ query: 'خطة الربع', kind: 'page', id: 'pg-1' })
    const parsed = parseResultLink(params(link))
    expect(parsed).toEqual({
      query: 'خطة الربع',
      kind: 'page',
      id: 'pg-1',
      pageId: 'pg-1',
      blockId: null,
    })
  })

  it('round-trips a block link as pageId#blockId', () => {
    const link = buildResultLink({ query: 'vigintiquintal', kind: 'block', id: 'pg-1#bl-2' })
    expect(parseResultLink(params(link))).toMatchObject({
      kind: 'block',
      pageId: 'pg-1',
      blockId: 'bl-2',
    })
  })

  it('refuses a link it cannot open rather than guessing', () => {
    expect(parseResultLink(params('/search/result?kind=page&id=pg-1'))).toBeNull()
    expect(parseResultLink(params('/search/result?q=x&kind=comment&id=pg-1'))).toBeNull()
    expect(parseResultLink(params('/search/result?q=x&kind=block&id=pg-1'))).toBeNull()
    expect(parseResultLink(params('/search/result?q=x&kind=page&id=pg-1%23bl-2'))).toBeNull()
  })
})

describe('what a link opens', () => {
  it('opens the page at the block while the block is there', () => {
    const link = parseResultLink(
      params(buildResultLink({ query: 'q', kind: 'block', id: 'pg-1#bl-2' })),
    )!
    const out = resolveResultLink(link, readable)
    expect(out.state).toBe('open-block')
    expect(out.openPath).toBe('/pages/pg-1#bl-2')
    expect(out.showTitle).toBe(false)
  })

  it('opens the page with a note when the block was removed since indexing', () => {
    const link = parseResultLink(
      params(buildResultLink({ query: 'q', kind: 'block', id: 'pg-1#bl-2' })),
    )!
    const out = resolveResultLink(link, { ...readable, blockExists: false })
    expect(out.state).toBe('open-page')
    expect(out.messageKey).toBe('collab.search.link.block-gone')
    expect(out.openPath).toBe('/pages/pg-1')
  })

  it('says the result is gone when the page is, and names nothing', () => {
    const link = parseResultLink(params(buildResultLink({ query: 'q', kind: 'page', id: 'pg-9' })))!
    const out = resolveResultLink(link, { ...readable, pageExists: false })
    expect(out.state).toBe('gone')
    expect(out.showTitle).toBe(false)
    expect(out.openPath).toBeNull()
    expect(out.prefilledQuery).toBe('q')
  })
})

describe('access that changed', () => {
  it('never names a title for someone who never had access', () => {
    const link = parseResultLink(params(buildResultLink({ query: 'q', kind: 'page', id: 'pg-1' })))!
    const out = resolveResultLink(link, {
      ...readable,
      canReadNow: false,
      previouslyRead: false,
      workspaceAllowsRequest: true,
    })
    expect(out.state).toBe('gone')
    expect(out.showTitle).toBe(false)
    expect(out.requestAccess).toBe(false)
  })

  it('names the title only for a reader whose access was revoked', () => {
    const link = parseResultLink(params(buildResultLink({ query: 'q', kind: 'page', id: 'pg-1' })))!
    const out = resolveResultLink(link, {
      ...readable,
      canReadNow: false,
      previouslyRead: true,
    })
    expect(out.state).toBe('revoked')
    expect(out.showTitle).toBe(true)
    expect(out.messageKey).toBe('collab.search.link.revoked')
  })

  it('offers the request action only where the workspace allows it', () => {
    const link = parseResultLink(params(buildResultLink({ query: 'q', kind: 'page', id: 'pg-1' })))!
    const revoked = { ...readable, canReadNow: false, previouslyRead: true }
    expect(
      resolveResultLink(link, { ...revoked, workspaceAllowsRequest: true }).requestAccess,
    ).toBe(true)
    expect(
      resolveResultLink(link, { ...revoked, workspaceAllowsRequest: false }).requestAccess,
    ).toBe(false)
  })

  it('logs a state and never the query or a title', () => {
    const marker = 'gamboge-marker-9f2'
    const link = parseResultLink(
      params(buildResultLink({ query: marker, kind: 'page', id: 'pg-1' })),
    )!
    const out = resolveResultLink(link, { ...readable, canReadNow: false, previouslyRead: true })
    expect(out.logLine).toBe('result-link state=revoked')
    expect(out.logLine).not.toContain(marker)
  })
})
