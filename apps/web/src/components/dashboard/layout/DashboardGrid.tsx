'use client'

/**
 * Reading-mode grid renderer (DSG-002): 12 columns, a layout per breakpoint with deterministic fallback, and
 * RTL for free (a CSS grid in a `dir="rtl"` container numbers columns from the right, so x mirrors while the
 * reading order stays). DOM order is reading order, so Tab follows what the learner sees.
 */
import React, { useEffect, useState } from 'react'
import {
  BREAKPOINT_MIN,
  layoutFor,
  readingOrder,
  type Breakpoint,
  type LayoutDoc,
} from '@learning-hub/core/layout-engine'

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
}: {
  doc: LayoutDoc
  bp: Breakpoint
  render: (widget: string, placementId: string) => React.ReactNode | null
  unsupportedLabel: string
}) {
  const slots = layoutFor(doc, bp)
  const byId = new Map(doc.items.map((p) => [p.id, p]))
  return (
    <div
      className="grid gap-3"
      style={{
        gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
        gridAutoRows: 'minmax(24px, auto)',
      }}
      data-testid="dashboard-grid"
    >
      {readingOrder(slots).map((id) => {
        const slot = slots.find((s) => s.id === id)!
        const placement = byId.get(id)!
        const node = render(placement.widget, id)
        return (
          <div
            key={id}
            className="min-w-0"
            style={{
              gridColumn: `${slot.box.x + 1} / span ${slot.box.w}`,
              gridRow: `${slot.box.y + 1} / span ${slot.box.h}`,
            }}
          >
            {node ?? <div className="panel text-sm text-secondary">{unsupportedLabel}</div>}
          </div>
        )
      })}
    </div>
  )
}
