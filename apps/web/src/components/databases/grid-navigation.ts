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
