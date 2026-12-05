/**
 * Who can edit a shared layout (DSG-403).
 *
 * Three modes only: private, view, edit, where edit includes view. A layout inside a shared page
 * inherits the page mode unless the layout sets a narrower one. Locked widgets cannot be moved,
 * resized or removed below owner level, and a personal widget on a shared layout always shows the
 * viewer's own values, never the owner's.
 *
 * Pure: the server enforces these decisions on every layout write; this module is the single place
 * the rules are written down.
 */

export type LayoutAccessMode = 'private' | 'view' | 'edit'

export const LAYOUT_ACCESS_MODES: readonly LayoutAccessMode[] = ['private', 'view', 'edit']

const RANK: Record<LayoutAccessMode, number> = { private: 0, view: 1, edit: 2 }

export function isLayoutAccessMode(value: unknown): value is LayoutAccessMode {
  return typeof value === 'string' && (LAYOUT_ACCESS_MODES as readonly string[]).includes(value)
}

/** The narrower of the two modes; a layout never widens what its page allows (rule 6). */
export function effectiveAccess(
  layout: LayoutAccessMode | undefined,
  page: LayoutAccessMode,
): LayoutAccessMode {
  if (!layout) return page
  return RANK[layout] <= RANK[page] ? layout : page
}

export function canView(mode: LayoutAccessMode): boolean {
  return RANK[mode] >= RANK.view
}

export function canWrite(mode: LayoutAccessMode): boolean {
  return mode === 'edit'
}

/** A locked widget is fixed for everyone below the layout owner (rule 3). */
export function widgetLocked(lockedWidgets: readonly string[], widgetId: string): boolean {
  return lockedWidgets.includes(widgetId)
}

export interface WidgetWriteDecision {
  allowed: boolean
  reason: 'ok' | 'no-write-access' | 'locked-widget'
}

/** Whether a person may move, resize, remove or reconfigure one widget. */
export function widgetWriteDecision(input: {
  mode: LayoutAccessMode
  isOwner: boolean
  lockedWidgets: readonly string[]
  widgetId: string
}): WidgetWriteDecision {
  if (!canWrite(input.mode)) return { allowed: false, reason: 'no-write-access' }
  if (!input.isOwner && widgetLocked(input.lockedWidgets, input.widgetId)) {
    return { allowed: false, reason: 'locked-widget' }
  }
  return { allowed: true, reason: 'ok' }
}

export interface PersonalWidgetData {
  /** Whose values the widget renders. */
  source: 'viewer' | 'shared'
  /** Id the widget must query with; the viewer's, never the owner's. */
  actorId: string
  /** Short note the widget shows when it renders personal values on a shared surface (rule 4). */
  note: 'shows-your-data' | null
}

/** Personal widgets on a shared layout always render the viewer's own values (rule 4). */
export function personalWidgetData(input: {
  personal: boolean
  viewerId: string
  ownerId: string
  shared: boolean
}): PersonalWidgetData {
  if (!input.personal) return { source: 'shared', actorId: input.viewerId, note: null }
  const ownData = input.viewerId === input.ownerId
  return { source: 'viewer', actorId: input.viewerId, note: ownData ? null : 'shows-your-data' }
}

/** Revocation takes effect on the next request: an open editor's next save is rejected (rule 5). */
export function saveDenied(mode: LayoutAccessMode): boolean {
  return !canWrite(mode)
}

/** The edit-bar access badge names the mode for the owner (rule 7). */
export function accessBadgeKey(mode: LayoutAccessMode): string {
  return `layout.access.${mode}`
}
