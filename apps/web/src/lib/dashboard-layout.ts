/**
 * Dashboard layout state (spec 06.01 DSG-001.3, DSG-002, DSG-003): loads the saved `LayoutDoc`, or builds one
 * from the legacy widget order so nothing changes for a learner who never customizes, keeps new widgets
 * visible, and saves through /api/layouts with the stale-save token. Edit drafts live in localStorage only.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  DASHBOARD_LAYOUT_ID,
  addPlacement,
  layoutFromLegacyOrder,
  type LayoutDoc,
} from '@learning-hub/core/layout-engine'
import { apiGet, apiSend } from '@/lib/transport'

export const DRAFT_KEY = 'lh.dashboard.layout.draft.v1'
export const WIDGET_SIZE = { full: { w: 12, h: 8 }, half: { w: 6, h: 8 } } as const

export interface WidgetMeta { id: string; title: string; span: 'full' | 'half' }

/** Make sure every registered widget has a placement, appended at the first free slot (new plugin widgets). */
export function withMissingWidgets(doc: LayoutDoc, widgets: readonly WidgetMeta[]): LayoutDoc {
  const have = new Set(doc.items.map((p) => p.widget))
  let next = doc
  for (const w of widgets) if (!have.has(w.id)) next = addPlacement(next, w.id, WIDGET_SIZE[w.span])
  return next
}

export function readDraft(): LayoutDoc | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY)
    return raw ? (JSON.parse(raw) as LayoutDoc) : null
  } catch {
    return null
  }
}
export function writeDraft(doc: LayoutDoc | null): void {
  try {
    if (doc) window.localStorage.setItem(DRAFT_KEY, JSON.stringify(doc))
    else window.localStorage.removeItem(DRAFT_KEY)
  } catch {
    /* private mode: the draft is a convenience only */
  }
}

export function useDashboardLayout(widgets: readonly WidgetMeta[], order: readonly string[]) {
  const [saved, setSaved] = useState<{ doc: LayoutDoc; updatedAt: string | null } | null>(null)

  useEffect(() => {
    let live = true
    apiGet<{ doc: LayoutDoc; updatedAt: string }>(`/api/layouts?id=${DASHBOARD_LAYOUT_ID}`)
      .then((r) => live && setSaved({ doc: r.doc, updatedAt: r.updatedAt }))
      .catch(() => live && setSaved({ doc: layoutFromLegacyOrder(order, widgets), updatedAt: null }))
    return () => {
      live = false
    }
    // The legacy order is read once; later reorders happen through the layout itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const doc = saved ? withMissingWidgets(saved.doc, widgets) : null

  const save = useCallback(async (next: LayoutDoc) => {
    const prev = saved?.updatedAt ?? null
    const res = prev
      ? await apiSend<{ doc: LayoutDoc; updatedAt: string }>('/api/layouts', 'POST', { action: 'save', id: DASHBOARD_LAYOUT_ID, doc: next, expectedUpdatedAt: prev })
      : await apiSend<{ doc: LayoutDoc; updatedAt: string }>('/api/layouts', 'POST', { action: 'create', doc: { ...next, id: DASHBOARD_LAYOUT_ID } })
    setSaved({ doc: res.doc, updatedAt: res.updatedAt })
    writeDraft(null)
    return res.doc
  }, [saved])

  const reset = useCallback(async () => {
    const fresh = layoutFromLegacyOrder(widgets.map((w) => w.id), widgets)
    return save(fresh)
  }, [save, widgets])

  return { doc, persisted: saved?.updatedAt != null, loading: saved === null, save, reset }
}
