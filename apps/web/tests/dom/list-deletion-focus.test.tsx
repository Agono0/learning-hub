/**
 * Deleting the dashboard you are looking at never drops focus to the body (PLAT-762, PLAT-915).
 *
 * The switcher closed the panel with `close(false)` after a delete, so the button that had focus
 * unmounted and focus landed on `document.body`: the next Tab started again from the top of the
 * page. The platform rule names the landing spot (the nearest stable landmark), and here that is
 * the trigger the panel was opened from.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LayoutSwitcher } from '@/components/dashboard/layout/LayoutSwitcher'
import type { LayoutSummaryRow } from '@/lib/layout-switcher'

const LAYOUTS: LayoutSummaryRow[] = [
  { id: 'a', name: 'Morning', surface: 'dashboard', position: 1, items: 6, updatedAt: '' },
]

const t = (key: string) => key

function mount(onDelete: () => void) {
  return render(
    <LayoutSwitcher
      layouts={LAYOUTS}
      activeId="a"
      t={t}
      onSwitch={() => undefined}
      onTemplate={() => undefined}
      onDuplicate={() => undefined}
      onRename={() => undefined}
      onDelete={onDelete}
      onReset={() => undefined}
    />,
  )
}

afterEach(cleanup)

describe('deleting the current dashboard', () => {
  it('returns focus to the switcher trigger instead of the body', async () => {
    const onDelete = vi.fn()
    mount(onDelete)
    await act(async () => undefined)

    const trigger = screen.getByRole('button', { name: 'designer.layout.switcher.open' })
    fireEvent.click(trigger)
    await act(async () => undefined)

    fireEvent.click(screen.getByText('designer.layout.switcher.delete'))
    fireEvent.click(screen.getByText('designer.layout.switcher.deleteConfirm'))

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(document.activeElement).not.toBe(document.body)
    expect(document.activeElement).toBe(trigger)
  })
})
