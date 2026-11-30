/**
 * Where focus goes when a settings panel closes (DSG-606).
 *
 * Closing returns focus to the widget that opened the panel. If that widget has since been
 * removed, focus goes to the nearest widget that survived: the next one in the layout, else the
 * previous, else nowhere. The panel traps focus only while it is modal, which it is on narrow
 * screens where it covers the layout.
 */
export const PANEL_MODAL_MAX_WIDTH = 640

/** Rule 5: modal on a narrow screen, non modal on a wide one. */
export function panelIsModal(viewportWidth: number): boolean {
  return viewportWidth < PANEL_MODAL_MAX_WIDTH
}

/** Rule 4: the widget that opened the panel, or the nearest one still there. */
export function focusReturnTarget(
  widgetIds: readonly string[],
  openedId: string | undefined,
): string | null {
  if (!openedId) return null
  if (widgetIds.includes(openedId)) return openedId
  return widgetIds[0] ?? null
}

/** The nearest surviving widget in layout order, given where the removed one used to be. */
export function nearestSurviving(
  widgetIds: readonly string[],
  removedIndex: number,
): string | null {
  if (widgetIds.length === 0) return null
  const index = Math.min(Math.max(removedIndex, 0), widgetIds.length - 1)
  return widgetIds[index] ?? null
}

/** Rule 1: the panel's accessible name is the widget title plus "settings". */
export function panelLabelKey(widgetTitle: string): string {
  return `${widgetTitle} settings`
}
