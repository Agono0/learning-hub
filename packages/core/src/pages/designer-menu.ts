/** Page menu policy (DSG-9000): unavailable actions are absent, never greyed out. */
export const DESIGNER_PAGE_ACTIONS = [
  'rename',
  'duplicate',
  'share',
  'archive',
  'export',
  'delete',
] as const
export type DesignerPageAction = (typeof DESIGNER_PAGE_ACTIONS)[number]

export function availablePageActions(
  available: Partial<Record<DesignerPageAction, boolean>>,
): DesignerPageAction[] {
  return DESIGNER_PAGE_ACTIONS.filter((action) => available[action] === true)
}
