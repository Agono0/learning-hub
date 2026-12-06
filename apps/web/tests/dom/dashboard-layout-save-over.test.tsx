/**
 * Saving over the dashboard row that already exists (defect 3 of #2199, fixed by #2209 at
 * 855a1c0c2c).
 *
 * `save()` posted `create` whenever no layout was active, which is the state after "Reset to the
 * default dashboard" and after switching back to the shipped dashboard. The row already existed, the
 * server answered 409, and the editor reported that the save had failed. `createOrOverwrite` now creates, asks
 * the server whether the id is taken, and writes over that row with its `updatedAt`. Nothing
 * exercised that fallback before this file: the save path lives inside the hook, and the other
 * layout tests are pure functions or source scans.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import {
  DASHBOARD_LAYOUT_ID,
  layoutFromLegacyOrder,
  type LayoutDoc,
} from '@learning-hub/core/layout-engine'
import { apiGet, apiSend } from '@/lib/transport'
import {
  useDashboardLayout,
  type DashboardLayoutState,
  type WidgetMeta,
} from '@/lib/dashboard-layout'

vi.mock('@/lib/transport', () => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

// Titles are catalog keys, not the English: the hook never renders them, and typing the copy here
// would put a catalog string in a test file that the copy gate then has to excuse.
const WIDGETS: WidgetMeta[] = [
  { id: 'stats', title: 'dash.widget.stats', span: 'full' },
  { id: 'quote', title: 'dash.widget.quote', span: 'half' },
]

const SAVED_AT = '2026-12-05T08:00:00.000Z'
const SHIPPED: LayoutDoc = {
  ...layoutFromLegacyOrder(
    WIDGETS.map((w) => w.id),
    WIDGETS,
  ),
  id: DASHBOARD_LAYOUT_ID,
}

const get = apiGet as unknown as ReturnType<typeof vi.fn>
const send = apiSend as unknown as ReturnType<typeof vi.fn>

/** The hook, mounted on a component with no markup, with its state kept in a mutable holder. */
function mountHook(): { current: DashboardLayoutState | null } {
  const state: { current: DashboardLayoutState | null } = { current: null }
  function Probe() {
    state.current = useDashboardLayout(
      WIDGETS,
      WIDGETS.map((w) => w.id),
    )
    return null
  }
  render(<Probe />)
  return state
}

beforeEach(() => {
  window.localStorage.clear()
  get.mockReset()
  send.mockReset()
})

afterEach(cleanup)

describe('saving the shipped dashboard', () => {
  it('writes over the row that holds the id when the create is refused', async () => {
    get.mockImplementation(async (url: string) => {
      if (url.includes('surface=dashboard')) return { layouts: [] }
      if (url.includes('id=')) return { doc: SHIPPED, updatedAt: SAVED_AT }
      return {}
    })
    // The refusal's message is deliberately not a 409 the client could parse: whether the id is
    // taken is answered by asking the server for the row, not by reading the error text.
    send
      .mockRejectedValueOnce(new Error('that id is taken'))
      .mockResolvedValueOnce({ doc: SHIPPED, updatedAt: '2026-12-05T09:00:00.000Z' })

    const state = mountHook()
    await waitFor(() => expect(state.current?.loading).toBe(false))
    await act(async () => {
      await state.current?.save(SHIPPED)
    })

    expect(send).toHaveBeenCalledTimes(2)
    expect(send.mock.calls[0][0]).toBe('/api/layouts')
    expect(send.mock.calls[0][2]).toMatchObject({ action: 'create' })
    expect(send.mock.calls[1][2]).toMatchObject({
      action: 'save',
      id: DASHBOARD_LAYOUT_ID,
      expectedUpdatedAt: SAVED_AT,
    })
  })

  it('keeps the create error when no row holds the id', async () => {
    get.mockImplementation(async (url: string) =>
      url.includes('surface=dashboard') ? { layouts: [] } : {},
    )
    send.mockRejectedValue(new Error('the server is down'))

    const state = mountHook()
    await waitFor(() => expect(state.current?.loading).toBe(false))

    await act(async () => {
      await expect(state.current?.save(SHIPPED)).rejects.toThrow('the server is down')
    })
    // One attempt, not a second write over a row that does not exist.
    expect(send).toHaveBeenCalledTimes(1)
    expect(send.mock.calls[0][2]).toMatchObject({ action: 'create' })
  })
})
