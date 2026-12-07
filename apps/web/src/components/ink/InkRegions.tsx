'use client'

/**
 * Ink regions on the page (spec 18.55 ZNE-001..008).
 *
 * A region is a labelled rectangle kept in page fractions, so the layer below is positioned in percent and is
 * the same place at any size. Three parts share one hook:
 *   - `RegionLayer` sits over the drawing. In "mark" mode a drag draws a rectangle; in "edit" mode a region can
 *     be dragged, resized from its corner, or moved with the arrow keys (Shift resizes, Escape puts it back).
 *     In "draw" mode it lets every pointer through, so writing is never blocked by a region.
 *   - `RegionsPanel` is the list: relabel, change kind, filter by kind, search by label or text, delete with undo,
 *     export, and optional suggestions from ink spacing (off until the reader turns them on).
 * Every change is saved on its own through `/api/ink/<owner>/<id>/regions`, and a failed save is shown, not hidden.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Download,
  Network,
  Image as ImageIcon,
  Sigma,
  StickyNote,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react'
import {
  KIND_BEHAVIOUR,
  NUDGE_STEP,
  REGION_KINDS,
  REGION_STYLES,
  arrowKeyOf,
  clampRect,
  countRegionsByKind,
  exportRegionsAsJson,
  exportRegionsAsText,
  PALM_IDLE,
  REGION_PEN_DEFAULT,
  handleDiameter,
  moveRectBy,
  notePointer,
  rejectsPalm,
  snapRect,
  nudgeRegion,
  patternDash,
  rectFromDrag,
  regionsOfKind,
  resizeRectBy,
  searchRegions,
  strokesToFractions,
  suggestRegions,
  toFraction,
  type Fraction,
  type PalmState,
  type PenPointerKind,
  type RegionPenPrefs,
  type Region,
  type RegionImage,
  type RegionKind,
  type RegionRect,
  type RegionSuggestion,
} from '@learning-hub/core/zones/index'
import { Button, Callout, Panel, SelectField, TextField } from '@/ui'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { RegionNotes } from '@/components/ink/InkRegionNotes'
import { saveBlob, svgToPngBlob } from '@/lib/ink-region-png'
import type { Translate } from '@/components/ink/InkPenSettings'

export type RegionMode = 'draw' | 'mark' | 'edit'

const ICONS = { Type, Network, Sigma, Image: ImageIcon, StickyNote } as const

const SAVE_DELAY_MS = 400

function newRegionId(): string {
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  return `r-${Date.now().toString(36)}-${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}`
}

export interface Draft {
  rect: RegionRect
  label: string
  kind: RegionKind
}

/** The pointer kind and the contact size a pointer event reports. */
function sampleOf(e: React.PointerEvent, type: 'down' | 'move' | 'up') {
  const kind: PenPointerKind =
    e.pointerType === 'pen' ? 'pen' : e.pointerType === 'touch' ? 'touch' : 'mouse'
  return { kind, type, at: e.timeStamp, contact: Math.max(e.width || 0, e.height || 0) }
}

export interface InkRegionsState {
  /** ZNE-007: this device's handle size, grid and palm rejection. */
  pen: RegionPenPrefs
  /** The kind of pointer that last worked the layer: the handle is sized for it. */
  pointerKind: PenPointerKind
  /** ZNE-007 rule 3: false when this pointer event is a resting palm and must be ignored. */
  accept: (e: React.PointerEvent, type: 'down' | 'move' | 'up') => boolean
  regions: Region[]
  mode: RegionMode
  setMode: (m: RegionMode) => void
  selectedId: string | null
  select: (id: string | null) => void
  draft: Draft | null
  setDraft: (d: Draft | null) => void
  commitDraft: () => Promise<void>
  filter: RegionKind | 'all'
  setFilter: (f: RegionKind | 'all') => void
  error: string | null
  lastRemoved: Region | null
  loaded: boolean
  suggestions: RegionSuggestion[]
  suggestionsOn: boolean
  setSuggestionsOn: (on: boolean) => void
  suggest: () => void
  acceptSuggestion: (index: number) => void
  discardSuggestion: (index: number) => void
  relabel: (id: string, label: string) => Promise<void>
  changeKind: (id: string, kind: RegionKind) => Promise<void>
  remove: (id: string) => Promise<void>
  undoRemove: () => Promise<void>
  /** Replace a region's rectangle on screen now; the save follows after a short pause. */
  previewRect: (id: string, rect: RegionRect) => void
  commitRect: (id: string) => void
  /** Put a region's rectangle back to what it was when the keyboard or pointer session began. */
  cancelRect: (id: string) => void
  beginRectSession: (id: string) => void
  nudge: (id: string, key: 'left' | 'right' | 'up' | 'down', shift: boolean) => void
  /** ZNE-004: save one region (or, with no id, every region on the page) as PNG pictures. */
  exportPng: (id?: string) => Promise<void>
  exporting: boolean
  /** ZNE-005: link a region to a note, or take the link away. */
  linkNote: (id: string, noteId: string) => Promise<void>
  unlinkNote: (id: string, noteId: string) => Promise<void>
  /** Notes whose title matches the query, for the picker; an empty query lists the newest. */
  findNotes: (query: string) => Promise<{ id: string; title: string }[]>
}

export function useInkRegions(opts: {
  ownerType: string
  ownerId: string
  pageNo?: number
  /** Strokes in page units, read when the reader asks for suggestions. */
  getStrokes: () => { points: Fraction[] }[]
  pageSize: { width: number; height: number }
  /** ZNE-007 preferences; omitted means the defaults. */
  pen?: RegionPenPrefs
  t: Translate
}): InkRegionsState {
  const { ownerType, ownerId, pageNo = 0, getStrokes, pageSize, t } = opts
  const pen = opts.pen ?? REGION_PEN_DEFAULT
  const palm = useRef<PalmState>(PALM_IDLE)
  const [lastKind, setLastKind] = useState<PenPointerKind>('mouse')
  const accept = useCallback(
    (e: React.PointerEvent, type: 'down' | 'move' | 'up') => {
      const sample = sampleOf(e, type)
      const refused = rejectsPalm(palm.current, sample, pen.palm)
      palm.current = notePointer(palm.current, sample)
      if (!refused) setLastKind(sample.kind)
      return !refused
    },
    [pen.palm],
  )
  const url = `/api/ink/${ownerType}/${ownerId}/regions`
  const [regions, setRegions] = useState<Region[]>([])
  const regionsRef = useRef<Region[]>([])
  const [loaded, setLoaded] = useState(false)
  const [mode, setMode] = useState<RegionMode>('draw')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [filter, setFilter] = useState<RegionKind | 'all'>('all')
  const [error, setError] = useState<string | null>(null)
  const [lastRemoved, setLastRemoved] = useState<Region | null>(null)
  const [suggestions, setSuggestions] = useState<RegionSuggestion[]>([])
  const [suggestionsOn, setSuggestionsOn] = useState(false)
  const session = useRef<Map<string, RegionRect>>(new Map())
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const apply = useCallback((next: Region[]) => {
    regionsRef.current = next
    setRegions(next)
  }, [])

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const body = await apiGet<{ regions: Region[] }>(url, { page: pageNo })
        if (alive) apply(Array.isArray(body.regions) ? body.regions : [])
      } catch {
        if (alive) setError(t('l6.ink.regions.loadError'))
      } finally {
        if (alive) setLoaded(true)
      }
    })()
    const pending = timers.current
    return () => {
      alive = false
      pending.forEach((h) => clearTimeout(h))
    }
    // Loaded once per page.
  }, [url, pageNo])

  const reasonOf = useCallback(
    (e: unknown): string => {
      const code = e instanceof HubApiError ? e.code : undefined
      if (code === 'label_required') return t('l6.ink.regions.labelRequired')
      if (code === 'empty_region') return t('l6.ink.regions.emptyRegion')
      if (code === 'region_limit') return t('l6.ink.regions.limit')
      return t('l6.ink.regions.saveError')
    },
    [t],
  )

  const save = useCallback(
    async (region: Region): Promise<boolean> => {
      try {
        const body = await apiSend<{ region: Region }>(url, 'PUT', {
          page: pageNo,
          region: {
            id: region.id,
            label: region.label,
            kind: region.kind,
            rect: region.rect,
            text: region.text,
          },
        })
        apply(
          regionsRef.current.some((r) => r.id === body.region.id)
            ? regionsRef.current.map((r) => (r.id === body.region.id ? body.region : r))
            : [...regionsRef.current, body.region],
        )
        setError(null)
        return true
      } catch (e) {
        setError(reasonOf(e))
        return false
      }
    },
    [url, pageNo, apply, reasonOf],
  )

  const commitDraft = useCallback(async () => {
    if (!draft) return
    if (!draft.label.trim()) {
      setError(t('l6.ink.regions.labelRequired'))
      return
    }
    const region: Region = {
      id: newRegionId(),
      page: pageNo,
      label: draft.label,
      kind: draft.kind,
      rect: clampRect(draft.rect),
      text: '',
      noteIds: [],
    }
    if (await save(region)) {
      setDraft(null)
      setSelectedId(region.id)
      setMode('edit')
    }
  }, [draft, pageNo, save, t])

  const [exporting, setExporting] = useState(false)
  const exportPng = useCallback(
    async (id?: string) => {
      setExporting(true)
      try {
        const body = await apiGet<{ images: RegionImage[]; skipped: string[] }>(url, {
          page: pageNo,
          export: 1,
          id,
        })
        if (body.images.length === 0) {
          setError(t('l6.ink.regions.exportEmpty'))
          return
        }
        for (const image of body.images) saveBlob(image.filename, await svgToPngBlob(image))
        setError(body.skipped.length > 0 ? t('l6.ink.regions.exportSkipped') : null)
      } catch {
        setError(t('l6.ink.regions.exportError'))
      } finally {
        setExporting(false)
      }
    },
    [url, pageNo, t],
  )

  const changeLink = useCallback(
    async (action: 'link' | 'unlink', id: string, noteId: string) => {
      try {
        const body = await apiSend<{ region: Region }>(url, 'POST', {
          action,
          id,
          noteId,
          page: pageNo,
        })
        apply(regionsRef.current.map((r) => (r.id === id ? body.region : r)))
        setError(null)
      } catch (e) {
        const code = e instanceof HubApiError ? e.code : undefined
        setError(
          code === 'note_limit'
            ? t('l6.ink.regions.noteLimit')
            : code === 'note_not_found'
              ? t('l6.ink.regions.noteGone')
              : t('l6.ink.regions.linkError'),
        )
      }
    },
    [url, pageNo, apply, t],
  )
  const linkNote = useCallback(
    (id: string, noteId: string) => changeLink('link', id, noteId),
    [changeLink],
  )
  const unlinkNote = useCallback(
    (id: string, noteId: string) => changeLink('unlink', id, noteId),
    [changeLink],
  )
  const findNotes = useCallback(async (query: string) => {
    try {
      const body = await apiGet<{ notes: { id: number; title: string }[] }>('/api/notes', {
        q: query.trim() || undefined,
      })
      return body.notes.map((n) => ({ id: String(n.id), title: n.title }))
    } catch {
      return []
    }
  }, [])

  const withRegion = (id: string, f: (r: Region) => Region) =>
    apply(regionsRef.current.map((r) => (r.id === id ? f(r) : r)))

  const relabel = useCallback(
    async (id: string, label: string) => {
      const current = regionsRef.current.find((r) => r.id === id)
      if (!current || label === current.label) return
      if (!label.trim()) {
        setError(t('l6.ink.regions.labelRequired'))
        return
      }
      await save({ ...current, label })
    },
    [save, t],
  )

  const changeKind = useCallback(
    async (id: string, kind: RegionKind) => {
      const current = regionsRef.current.find((r) => r.id === id)
      if (current && current.kind !== kind) await save({ ...current, kind })
    },
    [save],
  )

  const remove = useCallback(
    async (id: string) => {
      try {
        const body = await apiSend<{ region: Region }>(
          `${url}?page=${pageNo}&id=${encodeURIComponent(id)}`,
          'DELETE',
        )
        apply(regionsRef.current.filter((r) => r.id !== id))
        setLastRemoved(body.region)
        setSelectedId((s) => (s === id ? null : s))
        setError(null)
      } catch {
        setError(t('l6.ink.regions.saveError'))
      }
    },
    [url, pageNo, apply, t],
  )

  const undoRemove = useCallback(async () => {
    if (!lastRemoved) return
    try {
      const body = await apiSend<{ region: Region }>(url, 'POST', {
        action: 'restore',
        id: lastRemoved.id,
        page: pageNo,
      })
      apply([...regionsRef.current, body.region])
      setSelectedId(body.region.id)
      setLastRemoved(null)
      setError(null)
    } catch {
      setError(t('l6.ink.regions.saveError'))
    }
  }, [url, pageNo, lastRemoved, apply, t])

  const beginRectSession = useCallback((id: string) => {
    const r = regionsRef.current.find((x) => x.id === id)
    if (r && !session.current.has(id)) session.current.set(id, r.rect)
  }, [])

  const commitRect = useCallback(
    (id: string) => {
      const h = timers.current.get(id)
      if (h) clearTimeout(h)
      timers.current.set(
        id,
        setTimeout(() => {
          timers.current.delete(id)
          session.current.delete(id)
          const r = regionsRef.current.find((x) => x.id === id)
          if (r) void save(r)
        }, SAVE_DELAY_MS),
      )
    },
    [save],
  )

  const previewRect = useCallback(
    (id: string, rect: RegionRect) => {
      beginRectSession(id)
      withRegion(id, (r) => ({ ...r, rect }))
    },
    // withRegion only closes over refs and setters.
    [beginRectSession],
  )

  const cancelRect = useCallback((id: string) => {
    const h = timers.current.get(id)
    if (h) clearTimeout(h)
    timers.current.delete(id)
    const before = session.current.get(id)
    session.current.delete(id)
    if (before) apply(regionsRef.current.map((r) => (r.id === id ? { ...r, rect: before } : r)))
  }, [])

  const nudge = useCallback(
    (id: string, key: 'left' | 'right' | 'up' | 'down', shift: boolean) => {
      beginRectSession(id)
      apply(nudgeRegion(regionsRef.current, id, key, shift))
      commitRect(id)
    },
    [apply, beginRectSession, commitRect],
  )

  const suggest = useCallback(() => {
    if (!suggestionsOn) return
    const found = suggestRegions(strokesToFractions(getStrokes(), pageSize), { enabled: true })
    // A suggestion that sits on a region the reader already made is not offered again.
    const fresh = found.filter(
      (s) =>
        !regionsRef.current.some(
          (r) =>
            Math.abs(r.rect.x - s.rect.x) < 0.02 &&
            Math.abs(r.rect.y - s.rect.y) < 0.02 &&
            Math.abs(r.rect.w - s.rect.w) < 0.02 &&
            Math.abs(r.rect.h - s.rect.h) < 0.02,
        ),
    )
    setSuggestions(fresh)
  }, [suggestionsOn, getStrokes, pageSize])

  useEffect(() => {
    if (!suggestionsOn) setSuggestions([])
  }, [suggestionsOn])

  const acceptSuggestion = useCallback(
    (index: number) => {
      const s = suggestions[index]
      if (!s) return
      setDraft({ rect: clampRect(s.rect), label: '', kind: 'text' })
      setSuggestions((all) => all.filter((_, i) => i !== index))
    },
    [suggestions],
  )

  const discardSuggestion = useCallback(
    (index: number) => setSuggestions((all) => all.filter((_, i) => i !== index)),
    [],
  )

  return {
    pen,
    pointerKind: lastKind,
    accept,
    regions,
    mode,
    setMode,
    selectedId,
    select: setSelectedId,
    draft,
    setDraft,
    commitDraft,
    filter,
    setFilter,
    error,
    lastRemoved,
    loaded,
    suggestions,
    suggestionsOn,
    setSuggestionsOn,
    suggest,
    acceptSuggestion,
    discardSuggestion,
    relabel,
    changeKind,
    remove,
    undoRemove,
    previewRect,
    commitRect,
    cancelRect,
    beginRectSession,
    nudge,
    exportPng,
    exporting,
    linkNote,
    unlinkNote,
    findNotes,
  }
}

function boxStyle(rect: RegionRect): React.CSSProperties {
  return {
    left: `${rect.x * 100}%`,
    top: `${rect.y * 100}%`,
    width: `${rect.w * 100}%`,
    height: `${rect.h * 100}%`,
  }
}

function RegionBox({
  region,
  selected,
  interactive,
  state,
  t,
  highlight,
}: {
  region: Region
  selected: boolean
  interactive: boolean
  state: InkRegionsState
  t: Translate
  highlight: boolean
}) {
  const style = REGION_STYLES[region.kind]
  const Icon = ICONS[style.icon]
  const ref = useRef<HTMLDivElement | null>(null)
  const drag = useRef<{
    kind: 'move' | 'resize'
    start: Fraction
    origin: RegionRect
    box: DOMRect
  } | null>(null)

  const begin = (e: React.PointerEvent, kind: 'move' | 'resize') => {
    if (!interactive) return
    if (!state.accept(e, 'down')) return
    e.stopPropagation()
    const parent = ref.current?.parentElement?.getBoundingClientRect()
    if (!parent) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    state.select(region.id)
    state.beginRectSession(region.id)
    drag.current = { kind, start: toFraction(e, parent), origin: region.rect, box: parent }
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    if (!state.accept(e, 'move')) return
    const now = toFraction(e, d.box)
    const dx = now.x - d.start.x
    const dy = now.y - d.start.y
    state.previewRect(
      region.id,
      snapRect(
        d.kind === 'move' ? moveRectBy(d.origin, dx, dy) : resizeRectBy(d.origin, dx, dy),
        state.pen.grid,
      ),
    )
  }
  const end = (e?: React.PointerEvent) => {
    if (e) state.accept(e, 'up')
    if (!drag.current) return
    drag.current = null
    state.commitRect(region.id)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!interactive) return
    if (e.key === 'Escape') {
      drag.current = null
      state.cancelRect(region.id)
      e.preventDefault()
      return
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      void state.remove(region.id)
      return
    }
    const arrow = arrowKeyOf(e.key)
    if (arrow) {
      e.preventDefault()
      state.nudge(region.id, arrow, e.shiftKey)
    }
  }

  return (
    <div
      ref={ref}
      role="group"
      tabIndex={interactive ? 0 : -1}
      aria-label={`${region.label}, ${t(style.labelKey)}`}
      aria-describedby={interactive ? 'ink-region-keys' : undefined}
      data-testid="ink-region"
      data-region-id={region.id}
      data-kind={region.kind}
      data-pattern={style.pattern}
      className={`absolute rounded-md outline-offset-2 focus-visible:outline focus-visible:outline-2 ${
        interactive ? 'pointer-events-auto cursor-move' : 'pointer-events-none'
      }`}
      style={{
        ...boxStyle(region.rect),
        backgroundColor: `color-mix(in srgb, ${style.color} ${selected || highlight ? 22 : 10}%, transparent)`,
        boxShadow: highlight ? `0 0 0 3px ${style.color}` : undefined,
      }}
      onPointerDown={(e) => begin(e, 'move')}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={onKeyDown}
      onFocus={() => interactive && state.select(region.id)}
    >
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        data-testid="ink-region-outline"
      >
        <rect
          x="1"
          y="1"
          width="calc(100% - 2px)"
          height="calc(100% - 2px)"
          rx="6"
          fill="none"
          stroke={style.color}
          strokeWidth={2}
          strokeDasharray={patternDash(style.pattern, 2)}
          vectorEffect="non-scaling-stroke"
        />
        {style.pattern === 'double' && (
          <rect
            x="5"
            y="5"
            width="calc(100% - 10px)"
            height="calc(100% - 10px)"
            rx="4"
            fill="none"
            stroke={style.color}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <span
        className="pointer-events-none absolute -top-6 start-0 flex max-w-full items-center gap-1 truncate rounded px-1.5 py-0.5 text-xs font-medium text-white"
        style={{ backgroundColor: style.color }}
        dir="auto"
      >
        <Icon className="h-3 w-3 shrink-0" aria-hidden />
        <span className="truncate">{region.label}</span>
      </span>
      {interactive && selected && (
        <span
          data-testid="ink-region-handle"
          aria-hidden
          data-size={state.pen.handle}
          className="pointer-events-auto absolute cursor-nwse-resize rounded-full border-2 bg-white dark:bg-neutral-900"
          style={{
            borderColor: style.color,
            touchAction: 'none',
            width: handleDiameter(state.pointerKind, state.pen.handle),
            height: handleDiameter(state.pointerKind, state.pen.handle),
            bottom: -handleDiameter(state.pointerKind, state.pen.handle) / 2,
            insetInlineEnd: -handleDiameter(state.pointerKind, state.pen.handle) / 2,
          }}
          onPointerDown={(e) => begin(e, 'resize')}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
      )}
    </div>
  )
}

/** The layer over the drawing. Pass it to the pad's `overlay` slot. */
export function RegionLayer({
  state,
  t,
  highlightId,
}: {
  state: InkRegionsState
  t: Translate
  highlightId: string | null
}) {
  const layer = useRef<HTMLDivElement | null>(null)
  const start = useRef<Fraction | null>(null)
  const { mode, regions, selectedId, filter, draft, suggestions } = state
  const visible = filter === 'all' ? regions : regionsOfKind(regions, filter)

  const down = (e: React.PointerEvent) => {
    if (mode !== 'mark' || !layer.current) return
    if (!state.accept(e, 'down')) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    start.current = toFraction(e, layer.current.getBoundingClientRect())
    state.setDraft({
      rect: { x: start.current.x, y: start.current.y, w: 0, h: 0 },
      label: '',
      kind: 'text',
    })
  }
  const move = (e: React.PointerEvent) => {
    if (mode !== 'mark' || !start.current || !layer.current) return
    if (!state.accept(e, 'move')) return
    const now = toFraction(e, layer.current.getBoundingClientRect())
    state.setDraft({
      rect: snapRect(rectFromDrag(start.current, now), state.pen.grid),
      label: draft?.label ?? '',
      kind: draft?.kind ?? 'text',
    })
  }
  const up = (e: React.PointerEvent) => {
    state.accept(e, 'up')
    if (!start.current) return
    start.current = null
    // A click with no drag marks nothing: a region with no area cannot be seen, so none is started.
    if (draft && (draft.rect.w < 0.01 || draft.rect.h < 0.01)) state.setDraft(null)
  }

  return (
    <div
      ref={layer}
      data-testid="ink-region-layer"
      data-mode={mode}
      className={`absolute inset-0 z-10 ${mode === 'mark' ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'}`}
      style={{ touchAction: mode === 'mark' ? 'none' : undefined }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {visible.map((r) => (
        <RegionBox
          key={r.id}
          region={r}
          selected={r.id === selectedId}
          interactive={mode === 'edit'}
          state={state}
          t={t}
          highlight={r.id === highlightId}
        />
      ))}
      {suggestions.map((s, i) => (
        <div
          key={`${s.rect.x}-${s.rect.y}-${i}`}
          data-testid="ink-region-suggestion"
          className="pointer-events-none absolute rounded-md border-2 border-dotted border-neutral-500"
          style={boxStyle(s.rect)}
          aria-hidden
        />
      ))}
      {draft && draft.rect.w > 0 && draft.rect.h > 0 && (
        <div
          data-testid="ink-region-draft"
          className="pointer-events-none absolute rounded-md border-2 border-dashed"
          style={{ ...boxStyle(draft.rect), borderColor: REGION_STYLES[draft.kind].color }}
          aria-hidden
        />
      )}
    </div>
  )
}

/** Pages are stored from 0 and read from 1, so an export says the page number a reader counts. */
function pagesFromOne(regions: Region[]): Region[] {
  return regions.map((r) => ({ ...r, page: r.page + 1 }))
}

function download(name: string, mime: string, body: string) {
  const blob = new Blob([body], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

function KindOptions({ t }: { t: Translate }) {
  return (
    <>
      {REGION_KINDS.map((k) => (
        <option key={k} value={k}>
          {t(REGION_STYLES[k].labelKey)}
        </option>
      ))}
    </>
  )
}

const NO_REGIONS: Region[] = []

export function RegionsPanel({ state, t }: { state: InkRegionsState; t: Translate }) {
  const [query, setQuery] = useState('')
  const { mode, filter, draft, selectedId } = state
  // A state without a list shows an empty panel instead of taking the whole page down.
  const regions: Region[] = Array.isArray(state.regions) ? state.regions : NO_REGIONS
  const hits = useMemo(
    () => (query.trim() ? searchRegions(regions, query) : null),
    [regions, query],
  )
  const counts = useMemo(() => countRegionsByKind(regions), [regions])
  const shown = useMemo(() => {
    const base = filter === 'all' ? regions : regionsOfKind(regions, filter)
    if (!hits) return base
    const ids = new Set(hits.map((h) => h.region.id))
    return base.filter((r) => ids.has(r.id))
  }, [regions, filter, hits])

  const modes: { id: RegionMode; label: string }[] = [
    { id: 'draw', label: t('l6.ink.regions.mode.draw') },
    { id: 'mark', label: t('l6.ink.regions.mode.mark') },
    { id: 'edit', label: t('l6.ink.regions.mode.edit') },
  ]

  return (
    <Panel
      title={t('l6.ink.regions.title')}
      description={t('l6.ink.regions.subtitle')}
      data-testid="ink-regions-panel"
    >
      <div className="space-y-4">
        <div
          role="group"
          aria-label={t('l6.ink.regions.modeLabel')}
          className="flex flex-wrap gap-2"
        >
          {modes.map((m) => (
            <Button
              key={m.id}
              variant={mode === m.id ? 'primary' : 'secondary'}
              aria-pressed={mode === m.id}
              onClick={() => state.setMode(m.id)}
            >
              {m.label}
            </Button>
          ))}
        </div>
        <p id="ink-region-keys" className="text-xs text-tertiary">
          {t('l6.ink.regions.keys', { step: NUDGE_STEP })}
        </p>

        {state.error && (
          <Callout tone="warning" role="alert">
            {state.error}
          </Callout>
        )}

        {draft && draft.rect.w > 0 && draft.rect.h > 0 && (
          <form
            className="space-y-3 rounded-xl border border-black/10 p-3 dark:border-white/10"
            onSubmit={(e) => {
              e.preventDefault()
              void state.commitDraft()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') state.setDraft(null)
            }}
          >
            <TextField
              label={t('l6.ink.regions.label')}
              hint={t('l6.ink.regions.labelHint')}
              value={draft.label}
              aria-required
              autoFocus
              maxLength={120}
              onChange={(e) => state.setDraft({ ...draft, label: e.target.value })}
            />
            <SelectField
              label={t('l6.ink.regions.kind')}
              value={draft.kind}
              onChange={(e) => state.setDraft({ ...draft, kind: e.target.value as RegionKind })}
            >
              <KindOptions t={t} />
            </SelectField>
            <div className="flex gap-2">
              <Button type="submit">{t('l6.ink.regions.save')}</Button>
              <Button variant="ghost" type="button" onClick={() => state.setDraft(null)}>
                {t('l6.ink.regions.cancel')}
              </Button>
            </div>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label={t('l6.ink.regions.search')}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <SelectField
            label={t('l6.ink.regions.filter')}
            value={filter}
            onChange={(e) => state.setFilter(e.target.value as RegionKind | 'all')}
          >
            <option value="all">{t('l6.ink.regions.filterAll')}</option>
            <KindOptions t={t} />
          </SelectField>
        </div>
        <p className="text-xs text-tertiary" role="status" aria-live="polite">
          {t('l6.ink.regions.count', { shown: shown.length, total: regions.length })}
        </p>

        {state.loaded && regions.length === 0 && !draft && (
          <p className="text-sm text-tertiary">{t('l6.ink.regions.empty')}</p>
        )}

        <ul className="space-y-2">
          {shown.map((r) => {
            const style = REGION_STYLES[r.kind]
            const Icon = ICONS[style.icon]
            const hit = hits?.find((h) => h.region.id === r.id)
            return (
              <li
                key={r.id}
                data-testid="ink-region-row"
                className={`flex flex-wrap items-end gap-2 rounded-xl border p-2 ${
                  r.id === selectedId
                    ? 'border-black/40 dark:border-white/40'
                    : 'border-black/10 dark:border-white/10'
                }`}
              >
                <Icon
                  className="mb-2 h-4 w-4 shrink-0"
                  style={{ color: style.color }}
                  aria-hidden
                />
                <TextField
                  className="min-w-40 flex-1"
                  label={t('l6.ink.regions.label')}
                  defaultValue={r.label}
                  key={`${r.id}:${r.label}`}
                  maxLength={120}
                  onBlur={(e) => void state.relabel(r.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                  }}
                />
                <SelectField
                  label={t('l6.ink.regions.kind')}
                  value={r.kind}
                  onChange={(e) => void state.changeKind(r.id, e.target.value as RegionKind)}
                >
                  <KindOptions t={t} />
                </SelectField>
                <span className="mb-2 text-xs text-tertiary">
                  {t('l6.ink.regions.pageNo', { page: r.page + 1 })}
                  {hit?.matchedIn === 'text' ? ` · ${t('l6.ink.regions.matchedText')}` : ''}
                  {!KIND_BEHAVIOUR[r.kind].exportAsImage ? '' : ` · ${t('l6.ink.regions.asImage')}`}
                </span>
                <Button
                  variant="secondary"
                  onClick={() => {
                    state.select(r.id)
                    state.setMode('edit')
                  }}
                >
                  {t('l6.ink.regions.jump')}
                </Button>
                <Button
                  variant="secondary"
                  disabled={state.exporting}
                  aria-label={t('l6.ink.regions.exportOne', { label: r.label })}
                  onClick={() => void state.exportPng(r.id)}
                >
                  <ImageIcon className="h-4 w-4" aria-hidden /> {t('l6.ink.regions.exportPng')}
                </Button>
                <RegionNotes region={r} state={state} t={t} />
                <Button
                  variant="ghost"
                  aria-label={t('l6.ink.regions.delete', { label: r.label })}
                  onClick={() => void state.remove(r.id)}
                >
                  <Trash2 className="h-4 w-4 text-danger-text" aria-hidden />
                </Button>
              </li>
            )
          })}
        </ul>

        {state.lastRemoved && (
          <Callout tone="info">
            <span>{t('l6.ink.regions.removed', { label: state.lastRemoved.label })}</span>{' '}
            <Button variant="secondary" onClick={() => void state.undoRemove()}>
              <Undo2 className="h-4 w-4" aria-hidden /> {t('l6.ink.regions.undo')}
            </Button>
          </Callout>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={regions.length === 0}
            onClick={() =>
              download(
                'ink-regions.json',
                'application/json',
                exportRegionsAsJson(pagesFromOne(regions)),
              )
            }
          >
            <Download className="h-4 w-4" aria-hidden /> {t('l6.ink.regions.exportJson')}
          </Button>
          <Button
            variant="secondary"
            disabled={regions.length === 0}
            onClick={() =>
              download('ink-regions.txt', 'text/plain', exportRegionsAsText(pagesFromOne(regions)))
            }
          >
            <Download className="h-4 w-4" aria-hidden /> {t('l6.ink.regions.exportText')}
          </Button>
          <Button
            variant="secondary"
            disabled={regions.length === 0 || state.exporting}
            onClick={() => void state.exportPng()}
          >
            <ImageIcon className="h-4 w-4" aria-hidden /> {t('l6.ink.regions.exportAllPng')}
          </Button>
        </div>
        {Object.keys(counts).length > 0 && (
          <p className="text-xs text-tertiary">
            {REGION_KINDS.filter((k) => counts[k])
              .map((k) => `${t(REGION_STYLES[k].labelKey)} ${counts[k]}`)
              .join(' · ')}
          </p>
        )}

        <div className="space-y-2 border-t border-black/10 pt-3 dark:border-white/10">
          <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={state.suggestionsOn}
              onChange={(e) => state.setSuggestionsOn(e.target.checked)}
            />
            {t('l6.ink.regions.suggestOn')}
          </label>
          <p className="text-xs text-tertiary">{t('l6.ink.regions.suggestHint')}</p>
          {state.suggestionsOn && (
            <Button variant="secondary" onClick={state.suggest}>
              {t('l6.ink.regions.suggestRun')}
            </Button>
          )}
          {state.suggestions.map((s, i) => (
            <div
              key={i}
              className="flex items-center gap-2 text-sm"
              data-testid="ink-region-suggestion-row"
            >
              <span className="flex-1">
                {t('l6.ink.regions.suggestion', { strokes: s.strokeCount })}
              </span>
              <Button variant="secondary" onClick={() => state.acceptSuggestion(i)}>
                {t('l6.ink.regions.accept')}
              </Button>
              <Button variant="ghost" onClick={() => state.discardSuggestion(i)}>
                {t('l6.ink.regions.discard')}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  )
}
