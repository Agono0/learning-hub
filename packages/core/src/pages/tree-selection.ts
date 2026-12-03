/**
 * Spec 04.31 PGS-420 and PGS-425: the tree selection model. Pure state transitions,
 * client side only, never stored.
 */
export const SELECTION_LIMIT = 500
export const ANNOUNCE_MIN_INTERVAL_MS = 1000

export interface TreeSelection {
  selected: readonly string[]
  /** The row last toggled; the anchor for a shift range. */
  anchor: string | null
}

export const EMPTY_SELECTION: TreeSelection = { selected: [], anchor: null }

export type SelectionResult =
  | { ok: true; selection: TreeSelection }
  | { ok: false; reason: 'limit'; limit: number; selection: TreeSelection }

const within = (ids: readonly string[], limit: number, sel: TreeSelection): SelectionResult =>
  ids.length > limit
    ? { ok: false, reason: 'limit', limit, selection: sel }
    : { ok: true, selection: { selected: ids, anchor: sel.anchor } }

/** Modified click: toggle one row. The 501st row is refused with the limit. */
export function toggleRow(
  sel: TreeSelection,
  id: string,
  limit = SELECTION_LIMIT,
): SelectionResult {
  if (sel.selected.includes(id)) {
    return { ok: true, selection: { selected: sel.selected.filter((x) => x !== id), anchor: id } }
  }
  const next = within([...sel.selected, id], limit, sel)
  return next.ok ? { ok: true, selection: { selected: next.selection.selected, anchor: id } } : next
}

/** Shift click: select the visible rows between the anchor and the target, in visual order. */
export function selectRange(
  sel: TreeSelection,
  visible: readonly string[],
  target: string,
  limit = SELECTION_LIMIT,
): SelectionResult {
  const to = visible.indexOf(target)
  if (to < 0) return { ok: true, selection: sel }
  const from = sel.anchor === null ? -1 : visible.indexOf(sel.anchor)
  if (from < 0) return toggleRow(sel, target, limit)
  const [a, b] = from <= to ? [from, to] : [to, from]
  const merged = Array.from(new Set([...sel.selected, ...visible.slice(a, b + 1)]))
  const res = within(merged, limit, sel)
  return res.ok
    ? { ok: true, selection: { selected: res.selection.selected, anchor: sel.anchor } }
    : res
}

/** Select all picks the visible rows only; the caller says so in the UI. */
export function selectAllVisible(
  visible: readonly string[],
  limit = SELECTION_LIMIT,
): SelectionResult {
  return within(visible, limit, EMPTY_SELECTION)
}

/** Escape, or navigating to another page, clears the selection. */
export const clearSelection = (): TreeSelection => EMPTY_SELECTION

/** Add each selected row's descendants when "Include children" is on. */
export function withChildren(
  selected: readonly string[],
  childrenOf: (id: string) => readonly string[],
): string[] {
  const out = new Set<string>()
  const walk = (id: string) => {
    if (out.has(id)) return
    out.add(id)
    for (const c of childrenOf(id)) walk(c)
  }
  for (const id of selected) walk(id)
  return [...out]
}

/** Rows the person cannot act on stay selectable; the bar shows how many will be skipped. */
export function skippedCount(selected: readonly string[], canAct: (id: string) => boolean): number {
  return selected.filter((id) => !canAct(id)).length
}

/** Shift plus a horizontal arrow extends in visual order; in RTL the two arrows swap. */
export function extendDirection(
  key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown',
  rtl: boolean,
): -1 | 1 {
  if (key === 'ArrowUp') return -1
  if (key === 'ArrowDown') return 1
  const forward = key === 'ArrowRight'
  return (rtl ? !forward : forward) ? 1 : -1
}

/** Announce the count at most once per second. */
export function shouldAnnounce(lastAt: number | null, now: number): boolean {
  return lastAt === null || now - lastAt >= ANNOUNCE_MIN_INTERVAL_MS
}
