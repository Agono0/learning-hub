/**
 * The deleted-sources panel on its own (S5-RV5u): rows with and without dates, the highlight plural,
 * the empty state, restore and purge with their notes, and the same in Arabic. The words come from
 * the lane catalogs, so a reworded string does not break the test.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { CATALOGS, registerCatalog } from '@learning-hub/core/i18n'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'

const apiGet = vi.fn()
const apiSend = vi.fn()
// Spread the real module and override only the two calls: the panel imports `HubApiError` to pick
// its sentence by the refusal's code (5814), and a factory that lists exports by hand leaves that
// class undefined on the mock, so the refusal path throws before it can render anything.
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (...a: unknown[]) => apiGet(...a),
    apiSend: (...a: unknown[]) => apiSend(...a),
  }
})

import { HubApiError } from '@/lib/transport'
import { SourceTrashPanel } from '../../src/components/reading/SourceTrashPanel'

const lanes = Object.values(LANE_FILES)
const EN: Record<string, string> = Object.assign({}, ...lanes.map((l) => l.en))
const AR: Record<string, string> = Object.assign({}, ...lanes.map((l) => l.ar))

const dated = {
  id: 1,
  sourceId: 11,
  title: 'Dated source',
  kind: 'article',
  highlightCount: 2,
  deletedAt: '2026-11-01T10:00:00.000Z',
  expiresAt: '2026-12-01T10:00:00.000Z',
}
const undated = {
  id: 2,
  sourceId: 12,
  title: 'Undated source',
  kind: 'pdf',
  highlightCount: 1,
  deletedAt: '',
  expiresAt: '',
}
const none = {
  id: 3,
  sourceId: 13,
  title: 'Empty source',
  kind: 'pdf',
  highlightCount: 0,
  deletedAt: '2026-11-02T10:00:00.000Z',
  expiresAt: '2026-12-02T10:00:00.000Z',
}

function setLocale(locale: 'en' | 'ar') {
  registerCatalog('ar', AR)
  registerCatalog('en', { ...CATALOGS.en, ...EN })
  document.documentElement.lang = locale
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
}

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockReset()
  setLocale('en')
})
afterEach(() => {
  cleanup()
  document.documentElement.lang = ''
  document.documentElement.dir = ''
  window.localStorage.clear()
})

const rowOf = (title: string) => screen.getByText(new RegExp(title)).closest('li') as HTMLElement
const note = () => document.querySelector('[data-source-trash-note]')

describe('SourceTrashPanel', () => {
  it('shows the empty state when nothing is deleted, and says so when the list cannot load', async () => {
    apiGet.mockResolvedValue({ sources: [] })
    render(<SourceTrashPanel />)
    expect(await screen.findByText(EN['l6.sourceTrash.empty']!)).toBeTruthy()
    cleanup()
    // A read that failed is not an empty trash: the panel says the read failed and does not
    // answer "no deleted sources" from a request that never came back.
    apiGet.mockRejectedValue(new Error('offline'))
    render(<SourceTrashPanel />)
    expect(await screen.findByText(EN['l18.inbox.error']!)).toBeTruthy()
    expect(screen.queryByText(EN['l6.sourceTrash.empty']!)).toBeNull()
  })

  it('lists rows with and without dates, with the plural count', async () => {
    apiGet.mockResolvedValue({ sources: [dated, undated, none] })
    render(<SourceTrashPanel />)
    await screen.findByText(/Dated source/)
    expect(rowOf('Dated source').textContent).toMatch(/2 highlights/)
    expect(rowOf('Dated source').textContent).toContain('2026-11-01')
    expect(rowOf('Dated source').textContent).toContain('2026-12-01')
    expect(rowOf('Undated source').textContent).toMatch(/1 highlight(?!s)/)
    expect(rowOf('Undated source').textContent).not.toMatch(/20\d\d-/)
    expect(rowOf('Empty source').textContent).toMatch(/0 highlights/)
    expect(screen.queryByText(EN['l6.sourceTrash.empty']!)).toBeNull()
  })

  it('restores a row, says so, reloads and tells the page', async () => {
    apiGet.mockResolvedValueOnce({ sources: [dated] }).mockResolvedValueOnce({ sources: [] })
    apiSend.mockResolvedValue({ ok: true })
    const onRestored = vi.fn()
    render(<SourceTrashPanel onRestored={onRestored} />)
    await screen.findByText(/Dated source/)
    fireEvent.click(screen.getByRole('button', { name: EN['l6.sourceTrash.restore']! }))
    await waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1))
    expect(apiSend).toHaveBeenCalledWith('/api/reading/trash', 'POST', { restoreTrashId: 1 })
    await waitFor(() => expect(screen.getByText(EN['l6.sourceTrash.empty']!)).toBeTruthy())
    expect(note()?.textContent).toContain('Dated source')
  })

  it('names each refusal of a restore', async () => {
    apiGet.mockResolvedValue({ sources: [dated] })
    render(<SourceTrashPanel />)
    await screen.findByText(/Dated source/)
    const press = () =>
      fireEvent.click(screen.getByRole('button', { name: EN['l6.sourceTrash.restore']! }))
    // The panel reads the route's refusal code, not its wording (5814), so a refusal is a
    // HubApiError carrying `code`. The third entry is not one at all, and still gets the generic
    // sentence: that branch has to keep working for a network failure.
    for (const [code, key] of [
      ['duplicate', 'l6.sourceTrash.restoreDuplicate'],
      ['restore_window_closed', 'l6.sourceTrash.restoreExpired'],
      [null, 'l6.sourceTrash.restoreFail'],
    ] as const) {
      apiSend.mockRejectedValueOnce(
        code === null ? new Error('boom') : new HubApiError(409, 'refused', undefined, code),
      )
      press()
      await waitFor(() => expect(note()?.textContent).toBe(EN[key]))
    }
  })

  it('purges a row, and says when the purge fails', async () => {
    apiGet.mockResolvedValue({ sources: [dated] })
    apiSend.mockResolvedValueOnce({ ok: true })
    render(<SourceTrashPanel />)
    await screen.findByText(/Dated source/)
    fireEvent.click(screen.getByRole('button', { name: EN['l6.sourceTrash.purge']! }))
    await waitFor(() => expect(note()?.textContent).toContain('Dated source'))
    expect(apiSend).toHaveBeenCalledWith('/api/reading/trash?id=1', 'DELETE')
    apiSend.mockRejectedValueOnce(new Error('x'))
    fireEvent.click(screen.getByRole('button', { name: EN['l6.sourceTrash.purge']! }))
    await waitFor(() => expect(note()?.textContent).toBe(EN['l6.sourceTrash.purgeFail']))
  })

  it('speaks Arabic: empty state, plural forms, buttons and notes', async () => {
    setLocale('ar')
    apiGet.mockResolvedValueOnce({ sources: [] })
    render(<SourceTrashPanel />)
    expect(await screen.findByText(AR['l6.sourceTrash.empty']!)).toBeTruthy()
    expect(screen.queryByText(EN['l6.sourceTrash.empty']!)).toBeNull()
    cleanup()

    apiGet.mockResolvedValue({ sources: [dated, undated, none] })
    apiSend.mockRejectedValueOnce(new HubApiError(409, 'refused', undefined, 'duplicate'))
    render(<SourceTrashPanel />)
    await screen.findByText(AR['l6.sourceTrash.title']!)
    await waitFor(() => expect(screen.getAllByRole('button').length).toBe(6))
    expect(screen.getAllByRole('button', { name: AR['l6.sourceTrash.restore']! })).toHaveLength(3)
    expect(screen.getAllByRole('button', { name: AR['l6.sourceTrash.purge']! })).toHaveLength(3)
    expect(rowOf('Dated source').textContent).toContain('تظليلان')
    expect(rowOf('Undated source').textContent).toContain('تظليل واحد')
    expect(rowOf('Empty source').textContent).toContain('لا تظليلات')
    fireEvent.click(screen.getAllByRole('button', { name: AR['l6.sourceTrash.restore']! })[0]!)
    await waitFor(() => expect(note()?.textContent).toBe(AR['l6.sourceTrash.restoreDuplicate']))
  })
})
