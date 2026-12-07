'use client'

/**
 * Reading-mode grid renderer (DSG-002): 12 columns, a layout per breakpoint with deterministic fallback, and
 * RTL for free (a CSS grid in a `dir="rtl"` container numbers columns from the right, so x mirrors while the
 * reading order stays). DOM order is reading order, so Tab follows what the learner sees.
 *
 * The order and the keyboard behaviour are not decided here: `FocusManager` renders the cells in
 * `focusOrder()` and owns the tab stops, the skip links and the focus move after a layout change
 * (DSG-300). This file resolves the slots and hands it one item per widget.
 */
import React, { useEffect, useState } from 'react'
import {
  BREAKPOINT_MIN,
  layoutFor,
  type Breakpoint,
  type LayoutDoc,
} from '@learning-hub/core/layout-engine'
import type { SurfaceDirection } from '@learning-hub/core/a11y/focus-order'
import { FocusManager, type FocusManagerItem } from '@/components/designer/FocusManager'
import { GlassPanel } from '@/components/ui/glass-panel'

export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>('lg')
  useEffect(() => {
    const read = () =>
      setBp(
        window.innerWidth >= BREAKPOINT_MIN.lg
          ? 'lg'
          : window.innerWidth >= BREAKPOINT_MIN.md
            ? 'md'
            : 'sm',
      )
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return bp
}

export function DashboardGrid({
  doc,
  bp,
  render,
  unsupportedLabel,
  titles,
  direction = 'ltr',
}: {
  doc: LayoutDoc
  bp: Breakpoint
  render: (widget: string, placementId: string) => React.ReactNode | null
  unsupportedLabel: string
  /** Widget titles for the announcement that follows a focus move; falls back to the widget id. */
  titles?: Readonly<Record<string, string>>
  direction?: SurfaceDirection
}) {
  const slots = layoutFor(doc, bp)
  const byId = new Map(doc.items.map((p) => [p.id, p]))
  const items: FocusManagerItem[] = slots.map((slot) => {
    const placement = byId.get(slot.id)
    return {
      id: slot.id,
      title: titles?.[slot.id] ?? placement?.widget ?? slot.id,
      x: slot.box.x,
      y: slot.box.y,
      w: slot.box.w,
      style: {
        gridColumn: `${slot.box.x + 1} / span ${slot.box.w}`,
        gridRow: `${slot.box.y + 1} / span ${slot.box.h}`,
      },
      node: render(placement?.widget ?? '', slot.id) ?? (
        <GlassPanel radius={18} className="p-4 text-sm text-secondary">
          {unsupportedLabel}
        </GlassPanel>
      ),
    }
  })
  return (
    <FocusManager
      items={items}
      direction={direction}
      testId="dashboard-grid"
      className="grid gap-3"
      style={{
        gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
        gridAutoRows: 'minmax(24px, auto)',
      }}
    />
  )
}
