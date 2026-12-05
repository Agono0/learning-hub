/**
 * PWS-001: the offline page has a surface, and the worker's fallback points at
 * it.
 *
 * Two claims are checked here, and they are different claims:
 *
 * 1. The route answers the page the module renders, and that page passes the
 *    module's own checks. This is what the worker precaches.
 * 2. The route, the shipped `public/offline.html` and the worker's OFFLINE_URL
 *    all name the same document. If any of the three drifts, an offline reader
 *    gets a page nobody checked - which is the failure this test exists for.
 *
 * What this cannot prove: that a browser with the network off actually gets
 * this answer. That needs a running server and a real service worker; it is
 * stated as unverified in the pull request rather than implied by this file.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  OFFLINE_URL,
  checkOfflinePage,
  renderOfflinePage,
} from '@learning-hub/core/platform/offline-page'
import { GET } from '../app/offline/route'

const worker = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
const shipped = readFileSync(new URL('../public/offline.html', import.meta.url), 'utf8')

/**
 * The formatter wraps text and the renderer emits it on one line; the document
 * is the same. Same normalisation the core test uses.
 */
const normalize = (html: string): string =>
  html.replace(/>\s+/g, '>').replace(/\s+</g, '<').replace(/\s+/g, ' ').trim()

async function body(): Promise<string> {
  const res = GET()
  expect(res.status).toBe(200)
  expect(res.headers.get('content-type')).toBe('text/html; charset=utf-8')
  return await res.text()
}

describe('the offline route (PWS-001)', () => {
  it('answers the page the module renders, with no findings', async () => {
    const html = await body()
    expect(html).toBe(renderOfflinePage())
    expect(checkOfflinePage(html)).toEqual([])
  })

  it('is the same document as the shipped file, so neither can drift', async () => {
    expect(normalize(await body())).toBe(normalize(shipped))
  })

  it('is the URL the worker precaches and falls back to', () => {
    expect(OFFLINE_URL).toBe('/offline')
    expect(worker).toContain(`const OFFLINE_URL = '${OFFLINE_URL}'`)
    // Precached on install, and the navigation fallback when the network fails.
    expect(worker).toContain('cache.add(OFFLINE_URL)')
    expect(worker).toContain('cache.match(OFFLINE_URL)')
  })

  it('needs nothing but the request: no session, no data, no external asset', async () => {
    const html = await body()
    // The route takes no arguments, so nothing about a principal can reach it.
    expect(GET.length).toBe(0)
    expect(html).not.toMatch(/src="http|@font-face|fonts\.googleapis/)
  })
})
