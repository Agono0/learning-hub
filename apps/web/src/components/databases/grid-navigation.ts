/** A cell addressed by its row and property, as the table renders it. */
export interface GridCell {
  rowId: string
  propertyId: string
}

/**
 * The cell one step away from `from`, or null at an edge or when the origin is
 * not in the rendered grid. Steps count in rendered rows and columns, so an
 * arrow press never jumps past the visible table.
 */
export function nextGridCell(
  rowIds: readonly string[],
  propertyIds: readonly string[],
  from: GridCell,
  rowStep: number,
  colStep: number,
): GridCell | null {
  const row = rowIds.indexOf(from.rowId)
  const column = propertyIds.indexOf(from.propertyId)
  if (row < 0 || column < 0) return null
  const nextRow = row + rowStep
  const nextColumn = column + colStep
  if (nextRow < 0 || nextRow >= rowIds.length) return null
  if (nextColumn < 0 || nextColumn >= propertyIds.length) return null
  return { rowId: rowIds[nextRow], propertyId: propertyIds[nextColumn] }
}

/**
 * The cell Tab or Shift+Tab reaches from `from` (DBS-325 rule 1): movement crosses property
 * boundaries, so Tab on the last column continues on the first column of the next row, and
 * Shift+Tab on the first column continues on the last column of the previous row. The ends of the
 * grid hold: Tab on the last cell and Shift+Tab on the first cell answer null.
 */
export function tabGridCell(
  rowIds: readonly string[],
  propertyIds: readonly string[],
  from: GridCell,
  backwards = false,
): GridCell | null {
  const row = rowIds.indexOf(from.rowId)
  const column = propertyIds.indexOf(from.propertyId)
  if (row < 0 || column < 0 || !propertyIds.length) return null
  const step = backwards ? -1 : 1
  const flat = row * propertyIds.length + column + step
  if (flat < 0 || flat >= rowIds.length * propertyIds.length) return null
  return {
    rowId: rowIds[Math.floor(flat / propertyIds.length)],
    propertyId: propertyIds[flat % propertyIds.length],
  }
}
