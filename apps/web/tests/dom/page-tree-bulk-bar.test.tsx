/**
 * The bulk bar on the page tree (spec 04.31 PGS-421 to PGS-423).
 *
 * What matters here: the bar sends the selection and the action and nothing else, it shows the plan's
 * skips with the reason the core gave, a batch over a hundred pages will not run until the count is
 * typed, and a trash offers the undo that the same bulk action can perform.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s6d-page-shell'
import type { Page } from '@learning-hub/core/pages/index'

const send = vi.fn()
vi.mock('@/lib/transport', () => ({
  apiSend: (...args: unknown[]) => send(...args),
  apiGet: vi.fn(),
}))

const { PageTreeBulkBar } = await import('../../src/components/pages/PageTreeBulkBar')

const t = createTranslator('en', { en: laneEn }).t
afterEach(() => {
  cleanup()
  send.mockReset()
})

const page = (id: string, title: string): Page =>
  ({
    id,
    workspaceId: 'ws',
    parentId: null,
    kind: 'doc',
    title,
    icon: null,
    cover: null,
    properties: {},
    position: 'a',
    locked: false,
    width: null,
    footer: null,
    headerDate: null,
    noCopy: false,
    ownerPrincipalId: null,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
  }) as Page

const pages = [page('p1', 'One'), page('p2', 'Two'), page('p3', 'Three')]

const mount = (selected: string[], over: Record<string, unknown> = {}) =>
  render(
    <PageTreeBulkBar
      workspaceId="ws"
      pages={pages}
      selected={selected}
      limit={null}
      onClear={() => {}}
      run={async (fn: () => Promise<void>) => {
        await fn()
      }}
      ask={async () => true}
      onDone={() => {}}
      onNotice={() => {}}
      onError={() => {}}
      t={t}
      {...over}
    />,
  )

describe('PageTreeBulkBar', () => {
  it('says how many pages are selected and clears them', () => {
    const clear = vi.fn()
    mount(['p1', 'p2'], { onClear: clear })
    expect(screen.getByText(t('s6d.bulk.selected', { count: 2 }))).toBeTruthy()
    fireEvent.click(screen.getByText(t('s6d.bulk.clear')))
    expect(clear).toHaveBeenCalled()
  })

  it('sends the selection and the action, and offers the undo the same action performs', async () => {
    send.mockResolvedValue({
      action: 'trash',
      plan: {
        act: ['p1', 'p2'],
        skipped: [{ id: 'p3', reason: 'locked-target' }],
        externalLinked: 1,
      },
      result: { done: ['p1', 'p2'], skipped: [] },
      undoMs: 600000,
    })
    const done = vi.fn()
    mount(['p1', 'p2'], { onDone: done })
    fireEvent.click(screen.getByText(t('s6d.bulk.trash')))
    await waitFor(() => expect(send).toHaveBeenCalled())
    const [path, method, body] = send.mock.calls[0]
    expect(String(path)).toContain('/api/pages/bulk')
    expect(method).toBe('POST')
    expect(body).toMatchObject({ action: 'trash', ids: ['p1', 'p2'] })
    await waitFor(() => expect(done).toHaveBeenCalledWith('trash', ['p1', 'p2']))
    expect(screen.getByText(new RegExp(t('s6d.bulk.reason.locked-target')))).toBeTruthy()
    expect(screen.getByText(t('s6d.bulk.externalLinked', { count: 1 }))).toBeTruthy()
    expect(screen.getByText(t('s6d.bulk.undo'))).toBeTruthy()
  })

  it('does not move anything until a destination is chosen', () => {
    mount(['p1'])
    const move = screen.getByText(t('s6d.bulk.move')) as HTMLButtonElement
    expect(move.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText(t('s6d.merge.target')), { target: { value: 'p3' } })
    expect((screen.getByText(t('s6d.bulk.move')) as HTMLButtonElement).disabled).toBe(false)
  })

  it('asks for the count to be typed before a batch over a hundred pages runs', () => {
    const many = Array.from({ length: 101 }, (_, i) => `x${i}`)
    mount(many)
    const trash = screen.getByText(t('s6d.bulk.trash')) as HTMLButtonElement
    expect(trash.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText(t('s6d.bulk.confirmTyped', { word: '101' })), {
      target: { value: '101' },
    })
    expect((screen.getByText(t('s6d.bulk.trash')) as HTMLButtonElement).disabled).toBe(false)
  })

  it('renders nothing when nothing is selected and there is nothing to undo', () => {
    const { container } = mount([])
    expect(container.firstChild).toBeNull()
  })

  it('says which limit stopped the selection', () => {
    mount(['p1'], { limit: 500 })
    expect(screen.getByRole('alert').textContent).toBe(t('s6d.bulk.limit', { limit: 500 }))
  })
})
