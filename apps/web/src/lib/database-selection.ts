export const MAX_SELECTED_ROWS = 100
export interface RowSelection {
  ids: string[]
  anchor: string | null
}
export function toggleRowSelection(
  selection: RowSelection,
  id: string,
  visibleOrder: string[],
  range = false,
): RowSelection {
  const selected = new Set(selection.ids)
  if (
    range &&
    selection.anchor &&
    visibleOrder.includes(selection.anchor) &&
    visibleOrder.includes(id)
  ) {
    const a = visibleOrder.indexOf(selection.anchor),
      b = visibleOrder.indexOf(id)
    for (const rowId of visibleOrder.slice(Math.min(a, b), Math.max(a, b) + 1)) selected.add(rowId)
  } else if (selected.has(id)) selected.delete(id)
  else selected.add(id)
  if (selected.size > MAX_SELECTED_ROWS) throw new Error('Select at most 100 rows')
  return { ids: [...selected], anchor: id }
}
export function selectVisibleRows(
  selection: RowSelection,
  visible: string[],
  checked: boolean,
): RowSelection {
  const selected = new Set(selection.ids)
  for (const id of visible) {
    if (checked) selected.add(id)
    else selected.delete(id)
  }
  if (selected.size > MAX_SELECTED_ROWS) throw new Error('Select at most 100 rows')
  return { ids: [...selected], anchor: visible.at(-1) ?? selection.anchor }
}
export function hiddenSelectedCount(ids: string[], visible: string[]): number {
  const inView = new Set(visible)
  return ids.filter((id) => !inView.has(id)).length
}
