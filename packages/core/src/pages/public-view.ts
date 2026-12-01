/**
 * Public render of a designed page (DSG-806).
 *
 * AS BUILT: share levels and grants stay in pages/share-levels.ts and pages/share-surface.ts, and
 * layout access in designer/access.ts. This module adds the one rule those do not hold: what a
 * public visitor may see of a layout, so the owner's numbers never leave the owner's session.
 */

export type WidgetKind = 'personal' | 'shared' | 'neutral'

/**
 * Classification of the widgets that can appear in a layout. Personal widgets read the owner's own
 * data (due cards, streak, focus time); shared widgets read a source the visitor may be granted;
 * neutral widgets carry no personal data at all.
 */
export const WIDGET_KIND: Readonly<Record<string, WidgetKind>> = {
  dueCounts: 'personal',
  retentionForecast: 'personal',
  reviewHeatmap: 'personal',
  progress: 'personal',
  nextReview: 'personal',
  retention: 'personal',
  streak: 'personal',
  focusTime: 'personal',
  readiness: 'personal',
  weakTopics: 'personal',
  plan: 'personal',
  timer: 'personal',
  currentTask: 'personal',
  readingProgress: 'personal',
  resources: 'shared',
  databaseView: 'shared',
  deckNotes: 'shared',
  examCountdown: 'neutral',
  countdown: 'neutral',
  quote: 'neutral',
  staticText: 'neutral',
  divider: 'neutral',
}

export interface PublicWidgetInput {
  id: string
  /** Present only when the visitor's own grant lets them read the widget's source. */
  readable?: boolean
  kind?: WidgetKind
}

export interface PublicWidget {
  id: string
  kind: WidgetKind
  /** A placeholder is drawn only in the owner's edit preview, never on the live page. */
  placeholder: boolean
}

export interface PublicRender {
  visible: PublicWidget[]
  hidden: string[]
}

/**
 * Rules DSG-806.1 to DSG-806.3 and DSG-806.5: personal widgets never render for a visitor, a shared
 * widget needs the visitor's own read grant, and a placeholder appears only in the edit preview.
 */
export function publicRender(
  widgets: readonly PublicWidgetInput[],
  mode: 'live' | 'edit-preview',
): PublicRender {
  const visible: PublicWidget[] = []
  const hidden: string[] = []
  for (const widget of widgets) {
    const kind = widget.kind ?? WIDGET_KIND[widget.id] ?? 'personal'
    if (kind === 'personal') {
      hidden.push(widget.id)
      if (mode === 'edit-preview') visible.push({ id: widget.id, kind, placeholder: true })
      continue
    }
    if (kind === 'shared' && widget.readable !== true) {
      hidden.push(widget.id)
      continue
    }
    visible.push({ id: widget.id, kind, placeholder: false })
  }
  return { visible, hidden }
}

export interface PublicFooter {
  sharedBy: string
  updatedAt: number
  key: 'designer.public.footer'
}

/** Rule DSG-806.4: the live page states who shared it and when it was last updated. */
export function publicFooter(sharedBy: string, updatedAt: number): PublicFooter {
  return { sharedBy, updatedAt, key: 'designer.public.footer' }
}

/**
 * Rule DSG-806.7: a public payload carries widget kinds and labels only. A database id, a row count
 * or a source id in the payload is a leak, so this refuses to render and reports the keys instead.
 */
export const PUBLIC_LEAK_KEYS = [
  'databaseId',
  'sourceId',
  'rowCount',
  'cardCount',
  'dueCount',
  'ownerId',
  'pageId',
] as const

export type PublicPayloadCheck = { ok: true } | { ok: false; leaks: string[] }

export function publicPayloadCheck(payload: Readonly<Record<string, unknown>>): PublicPayloadCheck {
  const leaks: string[] = []
  for (const key of PUBLIC_LEAK_KEYS) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) leaks.push(key)
  }
  return leaks.length === 0 ? { ok: true } : { ok: false, leaks }
}

/** Rule DSG-806.6: sharing never rewrites the stored layout, so turning it off restores everything. */
export interface ShareState {
  shared: boolean
  layout: readonly string[]
}

export function shareToggle(stored: readonly string[], shared: boolean): ShareState {
  return { shared, layout: stored }
}
