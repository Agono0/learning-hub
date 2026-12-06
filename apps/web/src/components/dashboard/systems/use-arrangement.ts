'use client'

/**
 * Loads and saves one system's arrangement.
 *
 * A system owns its document: `dashboard-<system>` in the same table the grid's dashboards use
 * (designer_layouts, surface `dashboard`), so it syncs the same way and needs no migration. The
 * grid's own documents are untouched by every call here, and the grid's switcher filters this
 * prefix out (see useDashboardLayout).
 *
 * First open seeds from the person's current widget order (the same order the grid reads), then
 * saves, so switching systems is never destructive and switching back is free.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { BREAKPOINT_MIN, LAYOUT_VERSION, type LayoutDoc } from '@learning-hub/core/layout-engine'
import { apiGet, apiSend } from '@/lib/transport'
import {
  defaultArrangement,
  moveBlock,
  sanitize,
  seedArrangement,
  toggleHidden as toggleHiddenPure,
} from './arrangement'
import { arrangementDocId } from './registry'
import type { Arrangement, DashboardSystem } from './types'
import { DASHBOARD_ORDER_KEY, parseSavedOrder } from '../widget-order'

const ROW_HEIGHT = 8

function toDoc(system: DashboardSystem, arrangement: Arrangement): LayoutDoc {
  const clean = sanitize(system, arrangement)
  return {
    v: LAYOUT_VERSION,
    id: arrangementDocId(system.id),
    name: system.label,
    surface: 'dashboard',
    grid: { columns: 12, rowHeight: 24, gap: 12 },
    breakpoints: { sm: BREAKPOINT_MIN.sm, md: BREAKPOINT_MIN.md, lg: BREAKPOINT_MIN.lg },
    items: clean.order.map((blockId, i) => ({
      id: `b-${blockId}`,
      widget: blockId,
      config: {},
      pos: {
        sm: { x: 0, y: i * ROW_HEIGHT, w: 12, h: ROW_HEIGHT },
        md: { x: 0, y: i * ROW_HEIGHT, w: 12, h: ROW_HEIGHT },
        lg: { x: 0, y: i * ROW_HEIGHT, w: 12, h: ROW_HEIGHT },
      },
      hidden: clean.hidden.includes(blockId),
    })),
  }
}

function fromDoc(system: DashboardSystem, doc: LayoutDoc): Arrangement {
  const items = Array.isArray(doc.items) ? doc.items : []
  return sanitize(system, {
    order: items.map((p) => p.widget),
    hidden: items.filter((p) => p.hidden).map((p) => p.widget),
  })
}

function savedOrderFromDevice(): string[] {
  try {
    return parseSavedOrder(window.localStorage.getItem(DASHBOARD_ORDER_KEY)) ?? []
  } catch {
    return []
  }
}

export interface ArrangementState {
  arrangement: Arrangement
  loading: boolean
  /** True once the document exists on the server (a seed was created, or one was found). */
  persisted: boolean
  move: (id: string, dir: -1 | 1) => void
  toggleHidden: (id: string) => void
}

export function useSystemArrangement(system: DashboardSystem): ArrangementState {
  const [arrangement, setArrangement] = useState<Arrangement>(() => defaultArrangement(system))
  const [loading, setLoading] = useState(true)
  const [persisted, setPersisted] = useState(false)
  const updatedAt = useRef<string | null>(null)
  const dirty = useRef(false)
  const id = arrangementDocId(system.id)

  useEffect(() => {
    let live = true
    setLoading(true)
    setPersisted(false)
    updatedAt.current = null
    dirty.current = false
    ;(async () => {
      try {
        const list = await apiGet<{ layouts: { id: string }[] }>('/api/layouts?surface=dashboard')
        const exists = (list.layouts ?? []).some((l) => l.id === id)
        if (!exists) {
          const seeded = seedArrangement(system, savedOrderFromDevice())
          const created = await apiSend<{ doc: LayoutDoc; updatedAt: string }>(
            '/api/layouts',
            'POST',
            { action: 'create', doc: toDoc(system, seeded) },
          )
          if (!live) return
          updatedAt.current = created.updatedAt
          setArrangement(seeded)
          setPersisted(true)
          return
        }
        const found = await apiGet<{ doc: LayoutDoc; updatedAt: string }>(
          `/api/layouts?id=${encodeURIComponent(id)}`,
        )
        if (!live) return
        updatedAt.current = found.updatedAt
        setArrangement(fromDoc(system, found.doc))
        setPersisted(true)
      } catch {
        if (!live) return
        // Offline, or the document could not be read: the page still renders a sensible default.
        setArrangement(defaultArrangement(system))
        setPersisted(false)
      } finally {
        if (live) setLoading(false)
      }
    })()
    return () => {
      live = false
    }
  }, [id, system])

  const save = useCallback(
    async (next: Arrangement) => {
      if (!persisted) return
      try {
        const saved = await apiSend<{ doc: LayoutDoc; updatedAt: string }>('/api/layouts', 'POST', {
          action: 'save',
          id,
          doc: toDoc(system, next),
          expectedUpdatedAt: updatedAt.current ?? undefined,
        })
        updatedAt.current = saved.updatedAt
      } catch {
        // A stale token means another device moved first; the next edit re-reads on reload.
      }
    },
    [id, persisted, system],
  )

  const move = useCallback(
    (blockId: string, dir: -1 | 1) => {
      setArrangement((prev) => {
        const next = moveBlock(system, prev, blockId, dir)
        dirty.current = true
        void save(next)
        return next
      })
    },
    [save, system],
  )

  const toggleHidden = useCallback(
    (blockId: string) => {
      setArrangement((prev) => {
        const next = toggleHiddenPure(system, prev, blockId)
        dirty.current = true
        void save(next)
        return next
      })
    },
    [save, system],
  )

  return { arrangement, loading, persisted, move, toggleHidden }
}
