/**
 * Customize mode shows the widgets, not empty boxes with a grid size in them (report 2026-12-05).
 *
 * The cell used to render a title, a grip, a remove button and the raw "12 by 10" grid size, and
 * nothing else: the learner's screenshot of customize mode was two blank cards, which reads as a
 * dashboard that failed to load. The editor now draws the widget's own body read-only, and the grid
 * size is a readout for the move or resize in progress rather than a label every cell wears.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { layoutFromLegacyOrder, type LayoutDoc } from '@learning-hub/core/layout-engine'
import { DashboardCustomizer } from '@/components/dashboard/layout/DashboardCustomizer'
import type { WidgetMeta } from '@/lib/dashboard-layout'

const WIDGETS: WidgetMeta[] = [
  { id: 'stats', title: 'Stats', span: 'full' },
  { id: 'quote', title: 'Quote', span: 'half' },
]

const DOC: LayoutDoc = layoutFromLegacyOrder(['stats', 'quote'], WIDGETS)

/** Keys stay readable in an accessible name, with the params appended. */
const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}|${JSON.stringify(params)}` : key

/**
 * Typed, so the saved document can be read back off the mock. An untyped `vi.fn()` made
 * `mock.calls[0]` a zero-length tuple, which the web typecheck rejects (TS2493/TS2352).
 */
const saveMock = () => vi.fn(async (_doc: LayoutDoc) => undefined)

function mount(onSave = saveMock()) {
  const utils = render(
    <DashboardCustomizer
      initial={DOC}
      widgets={WIDGETS}
      bp="lg"
      rtl={false}
      t={t}
      renderPreview={(widgetId) => <p>{`preview:${widgetId}`}</p>}
      onSave={onSave}
      onClose={() => undefined}
    />,
  )
  return { ...utils, onSave }
}

const cellFor = (title: string) =>
  screen.getByRole('button', { name: new RegExp(`designer\\.layout\\.itemLabel.*${title}`) })

afterEach(cleanup)

describe('customize mode', () => {
  it('draws the widget bodies it is arranging', () => {
    const { container } = mount()
    const grid = container.querySelector('[data-testid="customizer-grid"]') as HTMLElement

    expect(screen.getByText('preview:stats')).toBeTruthy()
    expect(screen.getByText('preview:quote')).toBeTruthy()
    // The preview is not a second tab stop and not read out twice.
    const preview = screen.getByText('preview:stats').parentElement as HTMLElement
    expect(preview.getAttribute('aria-hidden')).toBe('true')
  })

  it('shows the grid size only while a widget is being moved', () => {
    const { container } = mount()
    const grid = container.querySelector('[data-testid="customizer-grid"]') as HTMLElement
    expect(grid.textContent).not.toContain('12 × 8')

    fireEvent.keyDown(cellFor('Stats'), { key: 'Enter' })
    expect(grid.textContent).toContain('12 × 8')

    fireEvent.keyDown(cellFor('Stats'), { key: 'Escape' })
    expect(grid.textContent).not.toContain('12 × 8')
  })

  it('removes a widget from the grid and saves the document without it', async () => {
    const { onSave } = mount()

    fireEvent.click(screen.getByRole('button', { name: /designer\.layout\.remove.*Stats/ }))
    expect(screen.queryByText('preview:stats')).toBeNull()
    expect(screen.getByText('preview:quote')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'designer.layout.save' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))

    const saved = onSave.mock.calls[0]![0] as LayoutDoc
    expect(saved.items.find((item) => item.widget === 'stats')?.hidden).toBe(true)
    expect(saved.items.find((item) => item.widget === 'quote')?.hidden).toBeFalsy()
  })

  it('keeps the widget catalog one tap away instead of below the whole grid', () => {
    mount()
    const toggle = screen.getByRole('button', { name: 'designer.layout.catalog' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    const region = document.getElementById(
      toggle.getAttribute('aria-controls') ?? '',
    ) as HTMLElement
    expect(region).toBeTruthy()
    expect(region.className).toContain('hidden')

    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(region.className).not.toContain('hidden')
  })
})
