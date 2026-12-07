/**
 * A dashboard switch must not retarget a save, and a draft must stay with its own dashboard (#2999,
 * #2994).
 *
 * The editor edits the dashboard it opened with, but the save used to take its target from whichever
 * dashboard was active when Save was pressed, so switching mid-edit wrote the open document over the
 * dashboard that had just become active. The first two tests pin the save to the document it is
 * handed; the last two pin the draft to the dashboard it was written on.
 *
 * Fixture ids come from `layoutFixtureId` in ../helpers/layout-fixtures: an id starting with
 * `dashboard-` is filtered out of the layout list, which is how a fixture ends up testing the create
 * path while it thinks it is testing the save path (#5782).
 *
 * These tests have not been run locally: local test runs are stopped on this branch, so the
 * dispatched CI run is their first execution.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { layoutFromLegacyOrder, type LayoutDoc } from '@learning-hub/core/layout-engine'
import { layoutFixtureId } from '../helpers/layout-fixtures'

const apiGet = vi.fn(async (_path: string, _query?: unknown) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(
  async (_path: string, _method: string, _body?: unknown) => ({}) as Record<string, unknown>,
)

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import {
  ACTIVE_KEY,
  DRAFT_KEY,
  readDraft,
  useDashboardLayout,
  writeDraft,
  type WidgetMeta,
} from '../../src/lib/dashboard-layout'

const WIDGETS: WidgetMeta[] = [
  { id: 'stats', title: 'Stats', span: 'full' },
  { id: 'quote', title: 'Quote', span: 'half' },
]
const ORDER = ['stats', 'quote']

const FIRST = layoutFixtureId('default')
const SECOND = layoutFixtureId('second')

const doc = (id: string, name: string): LayoutDoc => ({
  ...layoutFromLegacyOrder(ORDER, WIDGETS),
  id,
  name,
})

const A = doc(FIRST, 'Dashboard')
const B = doc(SECOND, 'Second dashboard')

const ROWS = [
  {
    id: FIRST,
    name: 'Dashboard',
    surface: 'dashboard',
    position: 0,
    items: 2,
    updatedAt: 't1',
  },
  {
    id: SECOND,
    name: 'Second dashboard',
    surface: 'dashboard',
    position: 1,
    items: 2,
    updatedAt: 't2',
  },
]

beforeEach(() => {
  window.localStorage.clear()
  apiGet.mockReset()
  apiSend.mockReset()
  apiGet.mockImplementation(async (path: string) => {
    if (path.includes('surface=dashboard')) return { layouts: ROWS }
    if (path.includes(`id=${SECOND}`)) return { doc: B, updatedAt: 't2' }
    return { doc: A, updatedAt: 't1' }
  })
  apiSend.mockImplementation(async (_path: string, _method: string, body?: unknown) => {
    const sent = body as { action?: string; id?: string; doc?: LayoutDoc } | undefined
    return { doc: sent?.doc ?? A, updatedAt: 't3' }
  })
})

afterEach(cleanup)

describe('a save after a dashboard switch', () => {
  it('writes the document the editor is holding, not the dashboard that became active', async () => {
    // The device was on the second dashboard when the editor opened on the first one.
    window.localStorage.setItem(ACTIVE_KEY, SECOND)

    const { result } = renderHook(() => useDashboardLayout(WIDGETS, ORDER))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.activeId).toBe(SECOND)

    await act(async () => {
      await result.current.save(A)
    })

    expect(apiSend).toHaveBeenCalledTimes(1)
    const [path, method, body] = apiSend.mock.calls[0]!
    expect(path).toBe('/api/layouts')
    expect(method).toBe('POST')
    const payload = body as { action: string; id: string; doc: LayoutDoc }
    expect(payload.action).toBe('save')
    expect(payload.id).toBe(FIRST)
    expect(payload.doc.id).toBe(FIRST)
    expect(payload.id).not.toBe(SECOND)
  })

  it('reads the stale-save token for the dashboard it is writing, not for the active one', async () => {
    window.localStorage.setItem(ACTIVE_KEY, SECOND)

    const { result } = renderHook(() => useDashboardLayout(WIDGETS, ORDER))
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.save(A)
    })

    const payload = apiSend.mock.calls[0]![2] as { expectedUpdatedAt?: string }
    expect(payload.expectedUpdatedAt).toBe('t1')
  })
})

describe('a draft and the dashboard it belongs to', () => {
  it('stores the dashboard it was written on beside the document', () => {
    writeDraft(A)
    const draft = readDraft()
    expect(draft?.layoutId).toBe(FIRST)
    expect(draft?.doc.id).toBe(FIRST)
  })

  it('reads a draft written before the owner was stored as belonging to its own dashboard', () => {
    // Drafts used to be the bare document; its own id is the only owner such a draft has.
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(B))
    const draft = readDraft()
    expect(draft?.layoutId).toBe(SECOND)
    expect(draft?.doc.id).toBe(SECOND)
  })
})
