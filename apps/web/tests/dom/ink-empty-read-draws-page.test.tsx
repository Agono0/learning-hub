/**
 * /ink draws its page when a read answers with no list, instead of landing on the error boundary
 * (#3358).
 *
 * The page read its strokes with `for (const item of body.strokes)` straight after `apiGet`, so a
 * body without that key threw `e is not iterable`, and the preset strip was handed `body.presets`
 * unguarded, which threw `Cannot read properties of undefined (reading 'map')`. Both are the same
 * defect: a read that answered with nothing was treated as a read that could not fail.
 *
 * The expected label is read from the lane catalog, never typed here. This proves the claim the
 * rendered ink-shots spec makes - the page is not on the error boundary - at the component level,
 * which is the level that runs here: the Playwright UI tier needs `next dev` on a database clone
 * and does not boot in this environment.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { en as inkEn } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { HubApiError } from '@/lib/transport'
import InkPage from '../../app/ink/page'

const STROKES = '/api/ink/page/ink-main/strokes'
const PAGE_LABEL = inkEn['l6.ink.page'] ?? 'l6.ink.page'

/** The reads the page and its panels make, answered the way the failing run answered them. */
function answerReads(strokes: () => Promise<unknown>) {
  stub.get.mockImplementation((url: string) => {
    if (String(url).includes('/regions')) return Promise.resolve({ regions: [] })
    if (String(url).includes('/presets')) return Promise.resolve({ presets: [], stored: false })
    if (String(url).includes('/strokes')) return strokes()
    return Promise.resolve({})
  })
}

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.send.mockResolvedValue({ ok: true })
})

afterEach(() => cleanup())

describe('/ink with a read that holds nothing', () => {
  it('draws the page when the strokes read answers 200 with no list', async () => {
    answerReads(() => Promise.resolve({}))
    render(<InkPage />)
    expect(await screen.findByRole('group', { name: PAGE_LABEL })).toBeTruthy()
    expect(screen.queryByText(inkEn['l6.ink.pageLoadError'] ?? 'l6.ink.pageLoadError')).toBeNull()
  })

  it('draws the empty page when the strokes read answers 404, not the error boundary', async () => {
    answerReads(() => Promise.reject(new HubApiError(404, 'not-found')))
    render(<InkPage />)
    expect(await screen.findByRole('group', { name: PAGE_LABEL })).toBeTruthy()
  })
})
