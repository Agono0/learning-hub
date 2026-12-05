/**
 * Dashboard layout state (spec 06.01 DSG-001.3, DSG-002, DSG-003, DSG-007, DSG-008): loads the learner's saved
 * dashboards, keeps the active one per device, falls back to a document built from the legacy widget order so
 * nothing changes for anyone who never customizes, keeps new widgets visible, and saves through /api/layouts with
 * the stale-save token. Edit drafts live in localStorage only.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { SYSTEM_DOC_PREFIX } from '@/components/dashboard/systems/registry'
import {
  DASHBOARD_LAYOUT_ID,
  addPlacement,
  layoutFromLegacyOrder,
  templateDoc,
  type LayoutDoc,
} from '@learning-hub/core/layout-engine'
import { apiGet, apiSend } from '@/lib/transport'
import { activeAfterDelete, newLayoutId, type LayoutSummaryRow } from '@/lib/layout-switcher'

export const DRAFT_KEY = 'lh.dashboard.layout.draft.v1'
export const ACTIVE_KEY = 'lh.dashboard.layout.active.v1'
export const WIDGET_SIZE = { full: { w: 12, h: 8 }, half: { w: 6, h: 8 } } as const

export interface WidgetMeta {
  id: string
  title: string
  span: 'full' | 'half'
}

/** Make sure every registered widget has a placement, appended at the first free slot (new plugin widgets). */
export function withMissingWidgets(doc: LayoutDoc, widgets: readonly WidgetMeta[]): LayoutDoc {
  const have = new Set(doc.items.map((p) => p.widget))
  let next = doc
  for (const w of widgets) if (!have.has(w.id)) next = addPlacement(next, w.id, WIDGET_SIZE[w.span])
  return next
}

/**
 * The document the customizer starts from. A learner who never saved a dashboard has no row on the
 * server, but they still have a dashboard on screen: the shipped order. Promoting that order to
 * placements is what lets "Customize" open on first use; without it the editor had no document to
 * show and the button only flipped a flag nobody could see.
 */
export function editingDoc(
  active: { doc: LayoutDoc } | null,
  widgets: readonly WidgetMeta[],
  order: readonly string[],
): LayoutDoc {
  const base = active ? active.doc : layoutFromLegacyOrder(order, widgets)
  return withMissingWidgets(base, widgets)
}

/**
 * Create the document, or write over the row that already holds its id (a reset, or a dashboard the
 * learner switched away from and came back to). Whether the id is taken is asked of the server rather
 * than read out of an error message, so a create that fails for any other reason keeps its own error.
 */
async function createOrOverwrite(
  doc: LayoutDoc,
  loadOne: (id: string) => Promise<{ id: string; doc: LayoutDoc; updatedAt: string } | null>,
): Promise<{ doc: LayoutDoc; updatedAt: string }> {
  try {
    return await apiSend<{ doc: LayoutDoc; updatedAt: string }>('/api/layouts', 'POST', {
      action: 'create',
      doc,
    })
  } catch (err) {
    const existing = await loadOne(doc.id).catch(() => null)
    if (!existing) throw err
    return apiSend<{ doc: LayoutDoc; updatedAt: string }>('/api/layouts', 'POST', {
      action: 'save',
      id: doc.id,
      doc,
      expectedUpdatedAt: existing.updatedAt,
    })
  }
}

export interface Draft {
  /** The dashboard this draft belongs to. A draft is not a document, it is a document plus whose it is. */
  layoutId: string
  doc: LayoutDoc
}

export function readDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { layoutId?: string; doc?: LayoutDoc } & Partial<LayoutDoc>
    if (parsed && typeof parsed === 'object' && parsed.doc && parsed.doc.id) {
      return { layoutId: parsed.layoutId ?? parsed.doc.id, doc: parsed.doc }
    }
    // Drafts written before the id was stored were a bare document, and its own id says whose it is.
    const legacy = parsed as LayoutDoc
    return legacy && legacy.id ? { layoutId: legacy.id, doc: legacy } : null
  } catch {
    return null
  }
}
export function writeDraft(doc: LayoutDoc | null): void {
  try {
    if (doc) window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ layoutId: doc.id, doc }))
    else window.localStorage.removeItem(DRAFT_KEY)
  } catch {
    /* private mode: the draft is a convenience only */
  }
}

export function readActiveId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}
export function writeActiveId(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(ACTIVE_KEY, id)
    else window.localStorage.removeItem(ACTIVE_KEY)
  } catch {
    /* private mode: the active layout falls back to the shipped dashboard */
  }
}

export interface DashboardLayoutState {
  /** The document to render, or null when the learner is on the shipped dashboard. */
  doc: LayoutDoc | null
  /** What the customizer edits: `doc`, or the shipped dashboard promoted to placements. Never null. */
  editable: LayoutDoc
  persisted: boolean
  loading: boolean
  /** Saved dashboards, in switcher order. */
  layouts: LayoutSummaryRow[]
  activeId: string | null
  error: string | null
  save: (doc: LayoutDoc) => Promise<LayoutDoc>
  reset: () => Promise<void>
  switchTo: (id: string | null) => Promise<void>
  applyTemplate: (templateId: string, name: string) => Promise<void>
  duplicate: (name: string) => Promise<void>
  rename: (name: string) => Promise<void>
  remove: () => Promise<void>
}

export function useDashboardLayout(
  widgets: readonly WidgetMeta[],
  order: readonly string[],
): DashboardLayoutState {
  const [layouts, setLayouts] = useState<LayoutSummaryRow[]>([])
  const [active, setActive] = useState<{ id: string; doc: LayoutDoc; updatedAt: string } | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const widgetsRef = useRef(widgets)
  widgetsRef.current = widgets

  const listLayouts = useCallback(async (): Promise<LayoutSummaryRow[]> => {
    const res = await apiGet<{ layouts: LayoutSummaryRow[] }>('/api/layouts?surface=dashboard')
    // The box grid shares this table with the other systems' own arrangements (`dashboard-<id>`,
    // see components/dashboard/systems/use-arrangement.ts). They are not saved dashboards, so the
    // switcher never lists them and never offers to rename or delete them from here.
    return (res.layouts ?? []).filter((l) => !l.id.startsWith(SYSTEM_DOC_PREFIX))
  }, [])

  const loadOne = useCallback(
    async (id: string): Promise<{ id: string; doc: LayoutDoc; updatedAt: string } | null> => {
      const res = await apiGet<{ doc: LayoutDoc; updatedAt: string }>(
        `/api/layouts?id=${encodeURIComponent(id)}`,
      )
      return res?.doc ? { id, doc: res.doc, updatedAt: res.updatedAt } : null
    },
    [],
  )

  // First load: the saved list, then the dashboard this device was last on (or the shipped one).
  useEffect(() => {
    let live = true
    const wanted = readActiveId()
    listLayouts()
      .catch(() => [] as LayoutSummaryRow[])
      .then(async (list) => {
        if (!live) return
        setLayouts(list)
        const known = wanted && list.some((l) => l.id === wanted) ? wanted : null
        const loaded = known ? await loadOne(known).catch(() => null) : null
        if (!live) return
        setActive(loaded)
        writeActiveId(loaded?.id ?? null)
        setLoading(false)
      })
      .catch(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
    // Loaded once: later reorders go through the layout itself, not through the legacy order.
    // `loadOne` is a useCallback with no dependencies, so listing it does not re-run the load.
  }, [loadOne])

  const doc = active ? withMissingWidgets(active.doc, widgets) : null
  const editable = editingDoc(active, widgets, order)

  const save = useCallback(
    async (next: LayoutDoc): Promise<LayoutDoc> => {
      // The write lands on the document the editor is holding, never on whichever dashboard happens
      // to be active when Save is pressed (#2996): a switch mid-edit used to retarget the save and
      // write the open document over the dashboard that had just become active.
      const targetId = next.id ?? active?.id ?? DASHBOARD_LAYOUT_ID
      const prev =
        layouts.find((l) => l.id === targetId)?.updatedAt ??
        (active?.id === targetId ? active.updatedAt : null)
      const body = { ...next, id: targetId }
      const res = prev
        ? await apiSend<{ doc: LayoutDoc; updatedAt: string }>('/api/layouts', 'POST', {
            action: 'save',
            id: targetId,
            doc: body,
            expectedUpdatedAt: prev,
          })
        : await createOrOverwrite(body, loadOne)
      setActive({ id: targetId, doc: res.doc, updatedAt: res.updatedAt })
      writeActiveId(targetId)
      writeDraft(null)
      setError(null)
      setLayouts(await listLayouts().catch(() => [] as LayoutSummaryRow[]))
      return res.doc
    },
    [active, layouts, listLayouts, loadOne],
  )

  const reset = useCallback(async () => {
    const fresh = layoutFromLegacyOrder(
      widgetsRef.current.map((w) => w.id),
      widgetsRef.current,
    )
    // Reset always lands on the shipped dashboard, whichever layout was active before.
    const res = await createOrOverwrite({ ...fresh, id: DASHBOARD_LAYOUT_ID }, loadOne)
    setActive({ id: DASHBOARD_LAYOUT_ID, doc: res.doc, updatedAt: res.updatedAt })
    writeActiveId(DASHBOARD_LAYOUT_ID)
    writeDraft(null)
    setError(null)
    setLayouts(await listLayouts().catch(() => [] as LayoutSummaryRow[]))
  }, [listLayouts, loadOne])

  const switchTo = useCallback(
    async (id: string | null) => {
      if (id === null) {
        setActive(null)
        writeActiveId(null)
        setError(null)
        return
      }
      try {
        const loaded = await loadOne(id)
        if (!loaded) {
          setError('That dashboard is gone.')
          setLayouts(await listLayouts().catch(() => [] as LayoutSummaryRow[]))
          return
        }
        setActive(loaded)
        writeActiveId(id)
        setError(null)
      } catch {
        setError('Could not open that dashboard.')
      }
    },
    [loadOne, listLayouts],
  )

  const applyTemplate = useCallback(
    async (templateId: string, name: string) => {
      const id = newLayoutId(templateId, layouts)
      const body = templateDoc(templateId, { id, name })
      try {
        const res = await apiSend<{ doc: LayoutDoc; updatedAt: string }>('/api/layouts', 'POST', {
          action: 'create',
          doc: body,
        })
        setActive({ id, doc: res.doc, updatedAt: res.updatedAt })
        writeActiveId(id)
        setError(null)
        setLayouts(await listLayouts().catch(() => [] as LayoutSummaryRow[]))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not create that dashboard.')
      }
    },
    [layouts, listLayouts],
  )

  const duplicate = useCallback(
    async (name: string) => {
      if (!active) return
      const newId = newLayoutId(`${active.id}-copy`, layouts)
      try {
        const res = await apiSend<{ doc: LayoutDoc; updatedAt: string }>('/api/layouts', 'POST', {
          action: 'duplicate',
          id: active.id,
          newId,
          name,
        })
        setActive({ id: newId, doc: res.doc, updatedAt: res.updatedAt })
        writeActiveId(newId)
        setError(null)
        setLayouts(await listLayouts().catch(() => [] as LayoutSummaryRow[]))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not duplicate that dashboard.')
      }
    },
    [active, layouts, listLayouts],
  )

  const rename = useCallback(
    async (name: string) => {
      if (!active) return
      try {
        await apiSend('/api/layouts', 'POST', { action: 'rename', id: active.id, name })
        setActive({ ...active, doc: { ...active.doc, name } })
        setError(null)
        setLayouts(await listLayouts().catch(() => [] as LayoutSummaryRow[]))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not rename that dashboard.')
      }
    },
    [active, listLayouts],
  )

  const remove = useCallback(async () => {
    if (!active) return
    const gone = active.id
    try {
      await apiSend('/api/layouts', 'POST', { action: 'archive', id: gone })
      const list = await listLayouts().catch(() => [] as LayoutSummaryRow[])
      setLayouts(list)
      const next = activeAfterDelete(list, gone, gone)
      if (next) {
        const loaded = await loadOne(next).catch(() => null)
        setActive(loaded)
        writeActiveId(loaded?.id ?? null)
      } else {
        setActive(null)
        writeActiveId(null)
      }
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete that dashboard.')
    }
  }, [active, listLayouts, loadOne])

  return {
    doc,
    editable,
    persisted: active !== null,
    loading,
    layouts,
    activeId: active?.id ?? null,
    error,
    save,
    reset,
    switchTo,
    applyTemplate,
    duplicate,
    rename,
    remove,
  }
}
