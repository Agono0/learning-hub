/**
 * DSG-001.3: the stored dashboard order (a list of widget ids) becomes a `LayoutDoc` once, without changing
 * what the learner sees. The old renderer shows `full` widgets on their own row and `half` widgets two to a row,
 * in order; the migration reproduces exactly that on lg and md, and sm stacks.
 */
import { GRID_COLUMNS, type LayoutDoc, type Placement } from './schema'

export interface LegacyWidget {
  id: string
  span: 'full' | 'half'
}
export const DASHBOARD_LAYOUT_ID = 'dashboard-default'

export function layoutFromLegacyOrder(
  order: readonly string[],
  widgets: readonly LegacyWidget[],
  rowHeight = 8,
): LayoutDoc {
  const span = new Map(widgets.map((w) => [w.id, w.span]))
  const items: Placement[] = []
  let y = 0
  let halfSlot: 0 | 1 = 0
  const seen = new Set<string>()
  for (const id of order) {
    if (seen.has(id) || !span.has(id)) continue
    seen.add(id)
    if (span.get(id) === 'full') {
      if (halfSlot === 1) {
        y += rowHeight
        halfSlot = 0
      }
      items.push({
        id,
        widget: id,
        config: {},
        pos: {
          lg: { x: 0, y, w: GRID_COLUMNS, h: rowHeight },
          md: { x: 0, y, w: GRID_COLUMNS, h: rowHeight },
        },
      })
      y += rowHeight
    } else {
      const x = halfSlot === 0 ? 0 : GRID_COLUMNS / 2
      items.push({
        id,
        widget: id,
        config: {},
        pos: {
          lg: { x, y, w: GRID_COLUMNS / 2, h: rowHeight },
          md: { x, y, w: GRID_COLUMNS / 2, h: rowHeight },
        },
      })
      if (halfSlot === 1) {
        y += rowHeight
        halfSlot = 0
      } else halfSlot = 1
    }
  }
  return {
    v: 1,
    id: DASHBOARD_LAYOUT_ID,
    name: 'Dashboard',
    surface: 'dashboard',
    grid: { columns: GRID_COLUMNS, rowHeight: 24, gap: 12 },
    breakpoints: { sm: 0, md: 720, lg: 1100 },
    items,
  }
}

/** Reading order of a layout back to widget ids: the reverse of the migration, used by code that still wants a list. */
export function orderFromLayout(doc: LayoutDoc): string[] {
  return [...doc.items]
    .filter((p) => !p.hidden)
    .sort(
      (a, b) =>
        (a.pos.lg?.y ?? 0) - (b.pos.lg?.y ?? 0) ||
        (a.pos.lg?.x ?? 0) - (b.pos.lg?.x ?? 0) ||
        a.id.localeCompare(b.id),
    )
    .map((p) => p.id)
}
