/**
 * Grid engine (DSG-001.2, DSG-002.2, DSG-002.3, DSG-003.4): deterministic overlap resolution with vertical
 * compaction, the small-screen derivation, RTL mirroring and keyboard move/resize. Our own implementation,
 * pure and synchronous. Order is always y, then x, then id, so the same input gives the same output.
 */
import {
  BREAKPOINTS,
  GRID_COLUMNS,
  type Box,
  type Breakpoint,
  type LayoutDoc,
  type Placement,
} from './schema'

export interface SizeLimits {
  minW: number
  minH: number
  maxW: number
  maxH: number
}
export const DEFAULT_LIMITS: SizeLimits = { minW: 1, minH: 1, maxW: GRID_COLUMNS, maxH: 200 }

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

const byReading = (a: { box: Box; id: string }, b: { box: Box; id: string }) =>
  a.box.y - b.box.y || a.box.x - b.box.x || a.id.localeCompare(b.id)

export interface Slot {
  id: string
  box: Box
  lock?: boolean
}

/**
 * Resolve overlaps by pushing items down, then compact upward so no item floats above free space. Locked items
 * never move for compaction; others flow around them. `priority` ids are placed first (the item being dragged
 * wins its cell and pushes the rest).
 */
export function resolveLayout(slots: readonly Slot[], priority: readonly string[] = []): Slot[] {
  const prio = new Set(priority)
  const clamp = (b: Box): Box => {
    const w = Math.max(1, Math.min(GRID_COLUMNS, Math.trunc(b.w)))
    return {
      x: Math.max(0, Math.min(GRID_COLUMNS - w, Math.trunc(b.x))),
      y: Math.max(0, Math.trunc(b.y)),
      w,
      h: Math.max(1, Math.trunc(b.h)),
    }
  }
  const items = slots.map((s) => ({ ...s, box: clamp(s.box) }))
  const placed: Slot[] = []
  const locked = items.filter((s) => s.lock && !prio.has(s.id)).sort(byReading)
  placed.push(...locked)
  const rest = items
    .filter((s) => !(s.lock && !prio.has(s.id)))
    .sort((a, b) => Number(prio.has(b.id)) - Number(prio.has(a.id)) || byReading(a, b))
  for (const s of rest) {
    const box = { ...s.box }
    if (!prio.has(s.id)) {
      // Compact: climb to the first row where nothing in the way.
      while (box.y > 0 && !placed.some((p) => overlaps({ ...box, y: box.y - 1 }, p.box))) box.y -= 1
    }
    while (placed.some((p) => overlaps(box, p.box))) box.y += 1
    placed.push({ ...s, box })
  }
  return placed.sort(byReading)
}

/** Resolve one breakpoint of a document; items without a box there are derived first. */
export function layoutFor(
  doc: LayoutDoc,
  bp: Breakpoint,
  priority: readonly string[] = [],
): Slot[] {
  const visible = doc.items.filter((p) => !p.hidden)
  const slots: Slot[] = deriveBoxes(visible, bp).map(({ id, box }) => ({
    id,
    box,
    lock: visible.find((p) => p.id === id)?.lock,
  }))
  return resolveLayout(slots, priority)
}

/**
 * A breakpoint with no stored box takes it from the next larger one (lg, then md), and sm stacks everything in
 * reading order in one column (DSG-002.2). Reading order comes from lg, falling back to md, then insertion.
 */
export function deriveBoxes(
  items: readonly Placement[],
  bp: Breakpoint,
): Array<{ id: string; box: Box }> {
  const chain: Breakpoint[] =
    bp === 'lg' ? ['lg', 'md', 'sm'] : bp === 'md' ? ['md', 'lg', 'sm'] : ['sm']
  const own = items.filter((p) => p.pos[bp])
  if (own.length === items.length) return items.map((p) => ({ id: p.id, box: p.pos[bp]! }))
  if (bp === 'sm') {
    const ordered = items
      .map((p, i) => ({
        p,
        box: p.pos.lg ?? p.pos.md ?? { x: 0, y: i * 4, w: GRID_COLUMNS, h: 4 },
        i,
      }))
      .sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x || a.p.id.localeCompare(b.p.id))
    let y = 0
    return ordered.map(({ p, box }) => {
      const mine = p.pos.sm
      if (mine) return { id: p.id, box: mine }
      const out = { x: 0, y, w: GRID_COLUMNS, h: box.h }
      y += box.h
      return { id: p.id, box: out }
    })
  }
  return items.map((p, i) => {
    for (const c of chain) if (p.pos[c]) return { id: p.id, box: p.pos[c]! }
    return { id: p.id, box: { x: 0, y: i * 4, w: GRID_COLUMNS, h: 4 } }
  })
}

/** RTL mirrors x (DSG-002.3): a box at the left in LTR appears at the right; widths and rows are unchanged. */
export function mirrorBox(box: Box): Box {
  return { ...box, x: GRID_COLUMNS - box.x - box.w }
}

/** Reading order of the resolved slots, top to bottom then start to end; Tab order follows it (DSG-002). */
export function readingOrder(slots: readonly Slot[]): string[] {
  return [...slots].sort(byReading).map((s) => s.id)
}

export type Direction = 'left' | 'right' | 'up' | 'down'
const DELTA: Record<Direction, [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
}

/** Keyboard move by one cell (DSG-003.4). In RTL, left and right swap so arrows follow what the user sees. */
export function moveSlot(slots: readonly Slot[], id: string, dir: Direction, rtl = false): Slot[] {
  const target = slots.find((s) => s.id === id)
  if (!target || target.lock) return [...slots]
  const eff: Direction = rtl ? (dir === 'left' ? 'right' : dir === 'right' ? 'left' : dir) : dir
  const [dx, dy] = DELTA[eff]
  const box = { ...target.box, x: target.box.x + dx, y: target.box.y + dy }
  return resolveLayout(
    slots.map((s) => (s.id === id ? { ...s, box } : s)),
    [id],
  )
}

/** Keyboard resize by one cell with the widget's own limits. */
export function resizeSlot(
  slots: readonly Slot[],
  id: string,
  dir: Direction,
  limits: SizeLimits = DEFAULT_LIMITS,
  rtl = false,
): Slot[] {
  const target = slots.find((s) => s.id === id)
  if (!target || target.lock) return [...slots]
  const eff: Direction = rtl ? (dir === 'left' ? 'right' : dir === 'right' ? 'left' : dir) : dir
  const [dx, dy] = DELTA[eff]
  const w = Math.max(limits.minW, Math.min(limits.maxW, target.box.w + dx))
  const h = Math.max(limits.minH, Math.min(limits.maxH, target.box.h + dy))
  return resolveLayout(
    slots.map((s) => (s.id === id ? { ...s, box: { ...s.box, w, h } } : s)),
    [id],
  )
}

/** First free slot for a new widget of a given size: scan rows top to bottom (DSG-004 add by keyboard). */
export function firstFreeSlot(slots: readonly Slot[], w: number, h: number): Box {
  const width = Math.min(GRID_COLUMNS, Math.max(1, w))
  for (let y = 0; ; y++) {
    for (let x = 0; x + width <= GRID_COLUMNS; x++) {
      const box = { x, y, w: width, h }
      if (!slots.some((s) => overlaps(box, s.box))) return box
    }
  }
}

/** Tidy up (DSG-003.6): compact everything with no priority item, rows snapped to the reading order. */
export function tidy(slots: readonly Slot[]): Slot[] {
  return resolveLayout(slots)
}

/** Write resolved slots back into a document for one breakpoint. Other breakpoints keep their stored boxes. */
export function applySlots(doc: LayoutDoc, bp: Breakpoint, slots: readonly Slot[]): LayoutDoc {
  const byId = new Map(slots.map((s) => [s.id, s.box]))
  return {
    ...doc,
    items: doc.items.map((p) =>
      byId.has(p.id) ? { ...p, pos: { ...p.pos, [bp]: byId.get(p.id)! } } : p,
    ),
  }
}

export { BREAKPOINTS }

/** Put one slot at an absolute box (pointer drag and drop); the rest flow around it. Locked items refuse. */
export function placeSlot(
  slots: readonly Slot[],
  id: string,
  box: Box,
  limits: SizeLimits = DEFAULT_LIMITS,
): Slot[] {
  const target = slots.find((s) => s.id === id)
  if (!target || target.lock) return [...slots]
  const w = Math.max(limits.minW, Math.min(limits.maxW, box.w))
  const h = Math.max(limits.minH, Math.min(limits.maxH, box.h))
  return resolveLayout(
    slots.map((s) => (s.id === id ? { ...s, box: { ...box, w, h } } : s)),
    [id],
  )
}

/** Remove a placement (hide keeps its place in the document; remove drops it). */
export function removePlacement(doc: LayoutDoc, id: string): LayoutDoc {
  return { ...doc, items: doc.items.filter((p) => p.id !== id) }
}

/** Add a placement at the first free slot of every breakpoint; ids are made unique by suffix. */
export function addPlacement(
  doc: LayoutDoc,
  widget: string,
  size: { w: number; h: number },
  config: Record<string, unknown> = {},
): LayoutDoc {
  const taken = new Set(doc.items.map((p) => p.id))
  let id = widget
  for (let n = 2; taken.has(id); n++) id = `${widget}-${n}`
  const pos: Placement['pos'] = {}
  for (const bp of BREAKPOINTS) {
    const slots = layoutFor(doc, bp)
    pos[bp] = firstFreeSlot(slots, bp === 'sm' ? GRID_COLUMNS : size.w, size.h)
  }
  return { ...doc, items: [...doc.items, { id, widget, config, pos }] }
}
