/**
 * The extract and passage buttons of the page surgery panel (PAGE-2): they read the selection from
 * the page body, send its offsets to the surgery route, and say what came back, including a refusal.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const net = vi.hoisted(() => {
  class HubApiError extends Error {
    status: number
    code?: string
    constructor(status: number, message: string, _detail?: unknown, code?: string) {
      super(message)
      this.status = status
      this.code = code
    }
  }
  return { apiGet: vi.fn(), apiSend: vi.fn(), HubApiError }
})
vi.mock('@/lib/transport', () => ({
  apiGet: net.apiGet,
  apiSend: net.apiSend,
  HubApiError: net.HubApiError,
}))

const shell = await import('@learning-hub/core/i18n/catalogs/lanes/s6d-page-shell')
const lane = await import('@learning-hub/core/i18n/catalogs/lanes/s6am-surgery-prefs')
const table: Record<string, string> = { ...shell.en, ...lane.en }
const t = (key: string, vars?: Record<string, string | number>) =>
  (table[key] ?? key)
    .replace(/\{count, plural, one \{([^}]*)\} other \{([^}]*)\}\}/, (_m, one, other) =>
      Number(vars?.count) === 1 ? one : other,
    )
    .replace(/#/g, String(vars?.count ?? ''))
    .replace(/\{(\w+)\}/g, (_m, key) => String(vars?.[key] ?? ''))

const { PageSurgeryPanel } = await import('../../src/components/pages/PageSurgeryPanel')

const open = (props: Partial<React.ComponentProps<typeof PageSurgeryPanel>> = {}) => {
  render(<PageSurgeryPanel workspaceId="w1" pageId="p1" t={t} {...props} />)
  fireEvent.click(screen.getByText(table['s6d.surgery.open']!))
}

const setClipboard = (writeText: () => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

beforeEach(() => {
  net.apiGet.mockReset()
  net.apiSend.mockReset()
  setClipboard(vi.fn().mockResolvedValue(undefined))
})
afterEach(cleanup)

describe('extract', () => {
  it('sends the selection offsets and the chosen mode, then reloads through onDone', async () => {
    net.apiSend.mockResolvedValue({ ok: true, created: { id: 'n', title: 'beta' } })
    const onDone = vi.fn()
    open({ getSelection: () => ({ start: 4, end: 9 }), onDone })
    fireEvent.click(screen.getByLabelText(table['s6d.extract.mode.embed']!))
    fireEvent.click(screen.getByRole('button', { name: table['s6d.extract.commit']! }))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(net.apiSend).toHaveBeenCalledWith('/api/pages/p1/surgery?workspaceId=w1', 'POST', {
      action: 'extract',
      start: 4,
      end: 9,
      mode: 'embed',
    })
    expect(screen.getByRole('status').textContent).toBe('Created beta')
  })

  it('asks for a selection and sends nothing when there is none', () => {
    open({ getSelection: () => null })
    fireEvent.click(screen.getByRole('button', { name: table['s6d.extract.commit']! }))
    expect(net.apiSend).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe(table['s6d.extract.noSelection'])
  })

  it('says why a too long selection was refused', async () => {
    net.apiSend.mockRejectedValue(new net.HubApiError(409, 'refused', undefined, 'too-long'))
    open({ getSelection: () => ({ start: 0, end: 30000 }) })
    fireEvent.click(screen.getByRole('button', { name: table['s6d.extract.commit']! }))
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(table['s6d.extract.refused.too-long']),
    )
  })

  it('is off on a page the person cannot edit', () => {
    open({ readOnly: true, getSelection: () => ({ start: 0, end: 3 }) })
    const button = screen.getByRole('button', { name: table['s6d.extract.commit']! })
    expect((button as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('passage link', () => {
  it('copies the link and shows the wiki form', async () => {
    net.apiSend.mockResolvedValue({
      ok: true,
      wiki: '[[Title#^p-1|quoted]]',
      url: 'http://localhost/notes/p1?block=p-1&range=2-8',
    })
    open({ getSelection: () => ({ start: 2, end: 8 }) })
    fireEvent.click(screen.getByRole('button', { name: table['s6d.passage.copy']! }))
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(table['s6am.passage.copied']),
    )
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      'http://localhost/notes/p1?block=p-1&range=2-8',
    )
    expect(screen.getByText(/\[\[Title#\^p-1\|quoted\]\]/)).toBeTruthy()
    const body = net.apiSend.mock.calls[0]![2] as Record<string, unknown>
    expect(body).toMatchObject({ action: 'passage', start: 2, end: 8 })
  })

  it('names the refusal for a selection across blocks', async () => {
    net.apiSend.mockRejectedValue(new net.HubApiError(400, 'refused', undefined, 'cross-block'))
    open({ getSelection: () => ({ start: 2, end: 80 }) })
    fireEvent.click(screen.getByRole('button', { name: table['s6d.passage.copy']! }))
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(
        table['s6am.passage.refused.cross-block'],
      ),
    )
  })

  it('tells the person to copy by hand when the clipboard is blocked', async () => {
    net.apiSend.mockResolvedValue({ ok: true, wiki: '[[T#^p|x]]', url: 'http://localhost/n' })
    setClipboard(vi.fn().mockRejectedValue(new Error('no')))
    open({ getSelection: () => ({ start: 1, end: 5 }) })
    fireEvent.click(screen.getByRole('button', { name: table['s6d.passage.copy']! }))
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(table['s6am.passage.copyBlocked']),
    )
  })
})
