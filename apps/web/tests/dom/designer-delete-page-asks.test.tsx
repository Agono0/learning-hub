/**
 * Deleting a page from the designer asks once (DSG-9001), then archives it.
 *
 * `DeletePageDialog` was written for this and nothing mounted it: the designer's page menu offered
 * no delete at all, so the only way to remove a page was to leave the designer. This drives the
 * real designer through the real transport seam (only `fetch` is replaced) and holds three things:
 * the menu offers the action, the action asks first and names the page, and answering Keep asks the
 * server for nothing while answering Delete sends exactly one archive.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PageDesigner } from '../../src/components/pages/designer/PageDesigner'

/**
 * The dropdown is Radix, which animates on open and close; in this DOM that surfaces as an
 * unhandled AbortError during cleanup. The menu's job in this test is only to show the actions the
 * designer hands it, so it is replaced with a plain one that calls `onSelect`.
 */
vi.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div role="menu">{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onSelect,
  }: {
    children: React.ReactNode
    onSelect?: () => void
  }) => (
    <button type="button" role="menuitem" onClick={() => onSelect?.()}>
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <hr />,
}))

const PAGE = {
  id: 'page-1',
  workspaceId: 'ws-1',
  parentId: null,
  kind: 'page',
  title: 'Week four',
  icon: null,
  cover: null,
  properties: {},
  position: 'a0',
  locked: false,
  width: null,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  deletedRootId: null,
}

/** The transport seam only ever reads a status, headers and the text body off a response. */
function reply(body: unknown): Response {
  return {
    status: 200,
    headers: {
      forEach: (fn: (value: string, key: string) => void) => fn('application/json', 'content-type'),
      get: () => 'application/json',
    },
    text: async () => JSON.stringify(body),
    arrayBuffer: async () => new ArrayBuffer(0),
  } as unknown as Response
}

interface Call {
  url: string
  method: string
  body: string
}

let calls: Call[] = []

beforeEach(() => {
  window.history.replaceState({}, '', '/pages/designer?workspaceId=ws-1&pageId=page-1')
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  calls = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown, init?: { method?: string; body?: string }) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      calls.push({ url, method, body: String(init?.body ?? '') })
      if (url.includes('/blocks')) return reply({ blocks: [] })
      if (url.includes('/archive')) return reply({ page: { ...PAGE, deletedAt: 1 } })
      return reply({ pages: [PAGE] })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

async function openDeleteQuestion() {
  render(<PageDesigner />)
  const trigger = await screen.findByRole('button', { name: 'Actions for Week four' })
  expect(trigger).not.toBeNull()
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
  await screen.findByRole('heading', { name: 'Delete Week four?' })
}

describe('the designer asks before it deletes a page', () => {
  it('offers the action and names the page in the question', async () => {
    await openDeleteQuestion()
    expect(screen.getByText('The page and its blocks will be gone.')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Keep page' })).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Keep page' }))
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Delete Week four?' })).toBeNull(),
    )
  })

  it('sends nothing when the answer is Keep', async () => {
    await openDeleteQuestion()
    fireEvent.click(screen.getByRole('button', { name: 'Keep page' }))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Delete Week four?' })).toBeNull())
    expect(calls.filter((c) => c.method !== 'GET')).toEqual([])
  })

  it('archives the page once when the answer is Delete', async () => {
    await openDeleteQuestion()
    fireEvent.click(screen.getByRole('button', { name: 'Delete page' }))
    await waitFor(() => {
      const archived = calls.filter((c) => c.url.includes('/archive'))
      expect(archived).toHaveLength(1)
      expect(archived[0].method).toBe('POST')
      expect(archived[0].url).toContain('/api/pages/page-1/archive')
      expect(archived[0].body).toContain('"archived":true')
    })
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Delete Week four?' })).toBeNull(),
    )
  })
})
