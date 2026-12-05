/**
 * A layouts row with no item count must not take the page down.
 *
 * `LayoutSwitcher` builds its panel on every render, so a row whose `items` is missing reached the
 * plural formatter during render and threw (`plural {n} needs a finite number, got nothing`), which
 * blanked the whole dashboard instead of dropping one count. The count is decoration; the page is not.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LayoutSwitcher } from '@/components/dashboard/layout/LayoutSwitcher'
import type { LayoutSummaryRow } from '@/lib/layout-switcher'

/** The real formatter throws on a missing count; this mirrors that so the guard is what is tested. */
const t = (key: string, params?: Record<string, string | number>) => {
  if (params && 'n' in params && !Number.isFinite(params.n)) {
    throw new Error(`plural {n} needs a finite number, got nothing, in key ${key}`)
  }
  return params ? `${key}|${JSON.stringify(params)}` : key
}

const row = (over: Partial<LayoutSummaryRow> = {}): LayoutSummaryRow => ({
  id: 'layout-1',
  name: 'Exam prep',
  surface: 'dashboard',
  position: 0,
  items: 12,
  updatedAt: '2026-12-05T00:00:00.000Z',
  ...over,
})

const handlers = {
  activeId: null as string | null,
  t,
  onSwitch: () => undefined,
  onTemplate: () => undefined,
  onDuplicate: () => undefined,
  onRename: () => undefined,
  onDelete: () => undefined,
  onReset: () => undefined,
}

describe('LayoutSwitcher row count', () => {
  afterEach(cleanup)

  it('renders a row that carries no item count instead of throwing', () => {
    const { items: _items, ...withoutCount } = row()
    render(<LayoutSwitcher layouts={[withoutCount as LayoutSummaryRow]} {...handlers} />)
    fireEvent.click(screen.getByRole('button', { name: /designer\.layout\.switcher\.open/ }))
    expect(screen.getByText('Exam prep')).toBeTruthy()
  })

  it('draws the count when the row carries one', () => {
    render(<LayoutSwitcher layouts={[row()]} {...handlers} />)
    fireEvent.click(screen.getByRole('button', { name: /designer\.layout\.switcher\.open/ }))
    expect(screen.getByText('designer.layout.switcher.items|{"n":12}')).toBeTruthy()
  })
})
