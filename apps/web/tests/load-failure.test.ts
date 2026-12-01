/**
 * A load that failed must not read as an empty page. These pin the wording of the
 * notice and the two screens where a failure used to look like "you have nothing".
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { loadFailureNotice } from '../src/lib/load-failure'

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')

describe('loadFailureNotice', () => {
  it('names what did not load and keeps the recovery wording', () => {
    const notice = loadFailureNotice(new Error('boom'), { what: 'your metrics', online: true })
    expect(notice.title).toBe("Couldn't load your metrics.")
    expect(notice.description.length).toBeGreaterThan(0)
    expect(notice.tone).toBe('danger')
  })

  it('reports offline as offline, not as a server error', () => {
    const offline = loadFailureNotice(new Error('fetch failed'), {
      what: 'this page',
      online: false,
    })
    const server = loadFailureNotice(new Error('fetch failed'), { what: 'this page', online: true })
    expect(offline.description).not.toBe(server.description)
    expect(offline.description.toLowerCase()).toContain('reconnect')
  })

  it('carries whether a retry can help', () => {
    const validation = loadFailureNotice(Object.assign(new Error('bad'), { status: 400 }), {
      what: 'this page',
    })
    expect(validation.canRetry).toBe(false)
  })
})

describe('a failed load is not an empty page', () => {
  it('the review screen does not say "no cards due" when the session failed', () => {
    const page = read('../app/review/page.tsx')
    const errorBranch = page.indexOf('if (session.isError)')
    const emptyBranch = page.indexOf('No cards due in this deck.')
    expect(errorBranch).toBeGreaterThan(0)
    // The failure branch is reached first, so the empty-deck line can only mean empty.
    expect(errorBranch).toBeLessThan(emptyBranch)
    expect(page).toContain('what="this review session"')
  })

  it('the metrics screen does not say "no tracked time yet" when the load failed', () => {
    const page = read('../app/metrics/page.tsx')
    expect(page).toContain('what="your metrics"')
    expect(page.indexOf('sessions.isError || reviews.isError')).toBeLessThan(
      page.indexOf('No tracked time yet'),
    )
  })
})
