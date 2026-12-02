'use client'

/**
 * VectorInkPad: handwriting and sketching on a vector page (spec 18/01).
 *
 * Unlike the older canvas `InkPad`, strokes stay as editable vectors: the pen,
 * the highlighter, two erasers (whole stroke, or cut only where you touch), a
 * rectangle selection you can move, grow, copy and delete, and unlimited undo.
 * All rules live in the pure `inkReducer` in core; this file is the view. It
 * renders an SVG, so zoom never blurs it and export is the same markup.
 *
 * Keyboard: P pen, H highlighter, E stroke eraser, X pixel eraser, V select,
 * Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z redo, Delete removes the selection, Escape
 * clears it. The toolbar uses logical (start/end) spacing so it mirrors in RTL.
 */
import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  Copy,
  Eraser,
  Highlighter,
  MousePointer2,
  PenLine,
  Redo2,
  Scissors,
  Trash2,
  Undo2,
} from 'lucide-react'
import {
  canRedo,
  canUndo,
  initialInkState,
  inkReducer,
  type InkTool,
} from '@learning-hub/core/ink/editor'
import {
  selectionBox,
  strokesToSvg,
  type InkPoint,
  type InkStroke,
} from '@learning-hub/core/ink/index'
import { createTranslator } from '@learning-hub/core'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from './cx'

export interface VectorInkPadProps {
  /** Strokes to start from. Read once; the pad owns the state afterwards. */
  initialStrokes?: InkStroke[]
  /** Called after every committed edit (not while a stroke is being drawn). */
  onChange?: (strokes: InkStroke[]) => void
  /** Page size in page units. The SVG scales to the container width. */
  pageWidth?: number
  pageHeight?: number
  readOnly?: boolean
  className?: string
}

const COLORS = [
  { label: 'Indigo', value: '#6366f1' },
  { label: 'Sky', value: '#0ea5e9' },
  { label: 'Emerald', value: '#10b981' },
  { label: 'Amber', value: '#f59e0b' },
  { label: 'Rose', value: '#f43f5e' },
  { label: 'Slate', value: '#64748b' },
]

const TOOLS: { tool: InkTool; label: string; key: string; Icon: typeof PenLine }[] = [
  { tool: 'pen', label: 'l6.ink.pen', key: 'p', Icon: PenLine },
  { tool: 'highlighter', label: 'l6.ink.highlighter', key: 'h', Icon: Highlighter },
  { tool: 'stroke-eraser', label: 'l6.ink.strokeEraser', key: 'e', Icon: Eraser },
  { tool: 'pixel-eraser', label: 'l6.ink.pixelEraser', key: 'x', Icon: Scissors },
  { tool: 'select', label: 'l6.ink.select', key: 'v', Icon: MousePointer2 },
]

const WIDTHS = [
  { label: 'l6.ink.fine', value: 2 },
  { label: 'l6.ink.medium', value: 4 },
  { label: 'l6.ink.thick', value: 8 },
]

const ERASER_RADIUS = 10

function pathOf(points: readonly InkPoint[]): string {
  if (points.length === 1) {
    const p = points[0]!
    return `M${p.x} ${p.y} L${p.x + 0.01} ${p.y}`
  }
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ')
}

export function VectorInkPad({
  initialStrokes,
  onChange,
  pageWidth = 1000,
  pageHeight = 640,
  readOnly = false,
  className,
}: VectorInkPadProps) {
  const [state, dispatch] = useReducer(inkReducer, initialStrokes ?? [], (s) => initialInkState(s))
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const svgRef = useRef<SVGSVGElement | null>(null)
  /** Points of the stroke being drawn. Held in a ref plus a state copy so the live path re-renders. */
  const [live, setLive] = useState<InkPoint[] | null>(null)
  const liveRef = useRef<InkPoint[] | null>(null)
  const startedAt = useRef(0)
  const [band, setBand] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const bandStart = useRef<{ x: number; y: number } | null>(null)
  const dragFrom = useRef<{ x: number; y: number } | null>(null)
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number } | null>(null)
  const [announce, setAnnounce] = useState('')

  // Notify the parent after each committed edit, skipping the very first render.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    onChange?.(state.strokes)
  }, [state.strokes, onChange])

  const toPage = useCallback(
    (e: { clientX: number; clientY: number }) => {
      const svg = svgRef.current
      if (!svg) return { x: 0, y: 0 }
      const r = svg.getBoundingClientRect()
      const w = r.width || pageWidth
      const h = r.height || pageHeight
      // In RTL the SVG is not mirrored (page coordinates are physical), so left is always left.
      return {
        x: ((e.clientX - r.left) / w) * pageWidth,
        y: ((e.clientY - r.top) / h) * pageHeight,
      }
    },
    [pageWidth, pageHeight],
  )

  const selBox = selectionBox(state.strokes.filter((s) => state.selection.includes(s.id)))

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { x, y } = toPage(e)
    const tool = state.tool
    if (tool === 'pen' || tool === 'highlighter') {
      startedAt.current = e.timeStamp
      const p: InkPoint = { x, y, p: e.pressure > 0 ? e.pressure : 0.5, t: 0 }
      liveRef.current = [p]
      setLive([p])
    } else if (tool === 'stroke-eraser' || tool === 'pixel-eraser') {
      dispatch({ type: 'erase-at', x, y, radius: ERASER_RADIUS })
      dragFrom.current = { x, y }
    } else if (tool === 'select') {
      const inside = selBox && x >= selBox.x0 && x <= selBox.x1 && y >= selBox.y0 && y <= selBox.y1
      if (inside) {
        dragFrom.current = { x, y }
        setDragOffset({ dx: 0, dy: 0 })
      } else {
        dispatch({ type: 'clear-selection' })
        bandStart.current = { x, y }
        setBand({ x0: x, y0: y, x1: x, y1: y })
      }
    }
  }

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly) return
    const { x, y } = toPage(e)
    if (liveRef.current) {
      const pts = liveRef.current
      const last = pts[pts.length - 1]!
      if (Math.hypot(x - last.x, y - last.y) < 0.5) return
      const next = [
        ...pts,
        {
          x,
          y,
          p: e.pressure > 0 ? e.pressure : 0.5,
          t: Math.round(e.timeStamp - startedAt.current),
        },
      ]
      liveRef.current = next
      setLive(next)
    } else if (
      dragFrom.current &&
      (state.tool === 'stroke-eraser' || state.tool === 'pixel-eraser')
    ) {
      dispatch({ type: 'erase-at', x, y, radius: ERASER_RADIUS })
    } else if (dragFrom.current && state.tool === 'select') {
      setDragOffset({ dx: x - dragFrom.current.x, dy: y - dragFrom.current.y })
    } else if (bandStart.current) {
      const b = bandStart.current
      setBand({
        x0: Math.min(b.x, x),
        y0: Math.min(b.y, y),
        x1: Math.max(b.x, x),
        y1: Math.max(b.y, y),
      })
    }
  }

  const finish = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly) return
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Capture may already be released.
    }
    if (liveRef.current) {
      dispatch({ type: 'commit-stroke', points: liveRef.current })
      liveRef.current = null
      setLive(null)
    }
    if (dragFrom.current && state.tool === 'select' && dragOffset) {
      dispatch({ type: 'move-selection', dx: dragOffset.dx, dy: dragOffset.dy })
    }
    if (bandStart.current && band) {
      dispatch({ type: 'select-rect', rect: band })
    }
    dragFrom.current = null
    bandStart.current = null
    setDragOffset(null)
    setBand(null)
  }

  // Keyboard shortcuts, only when the pad (or nothing else editable) has focus.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return
    const meta = e.metaKey || e.ctrlKey
    const k = e.key.toLowerCase()
    if (meta && k === 'z') {
      e.preventDefault()
      dispatch({ type: e.shiftKey ? 'redo' : 'undo' })
    } else if (meta && k === 'y') {
      e.preventDefault()
      dispatch({ type: 'redo' })
    } else if (k === 'delete' || k === 'backspace') {
      if (state.selection.length > 0) {
        e.preventDefault()
        dispatch({ type: 'delete-selection' })
        setAnnounce('Selection deleted')
      }
    } else if (k === 'escape') {
      dispatch({ type: 'clear-selection' })
    } else if (!meta && !e.altKey) {
      const hit = TOOLS.find((t) => t.key === k)
      if (hit) {
        dispatch({ type: 'tool', tool: hit.tool })
        setAnnounce(t(hit.label))
      }
    }
  }

  const dragging = dragOffset ?? { dx: 0, dy: 0 }
  const liveStyle = state.tool === 'highlighter'
  const empty = state.strokes.length === 0 && !live

  return (
    <div
      className={cx('panel-elevated flex flex-col gap-3 !p-3 sm:!p-4', className)}
      role="group"
      dir={dir}
      aria-label={t('l6.ink.page')}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      {!readOnly && (
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-2"
          role="toolbar"
          aria-label={t('l6.ink.tools')}
        >
          <div className="flex items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5">
            {TOOLS.map(({ tool, label, key, Icon }) => (
              <button
                key={tool}
                type="button"
                title={`${t(label)} (${key.toUpperCase()})`}
                aria-label={t(label)}
                aria-pressed={state.tool === tool}
                onClick={() => dispatch({ type: 'tool', tool })}
                className={cx(
                  'flex h-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-9 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-400',
                  state.tool === tool
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-secondary hover:bg-black/5 hover:text-strong dark:hover:bg-white/10',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Colour">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.label}
                aria-label={c.label}
                aria-pressed={state.color === c.value}
                onClick={() => dispatch({ type: 'color', color: c.value })}
                style={{ backgroundColor: c.value }}
                className={cx(
                  'h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-8 rounded-lg transition-transform duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400',
                  state.color === c.value
                    ? 'scale-110 ring-2 ring-indigo-400 ring-offset-2 ring-offset-transparent'
                    : 'opacity-75 hover:opacity-100',
                )}
              />
            ))}
          </div>

          <div
            className="flex items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5"
            role="group"
            aria-label="Pen size"
          >
            {WIDTHS.map((w) => (
              <button
                key={w.value}
                type="button"
                aria-pressed={state.width === w.value}
                onClick={() => dispatch({ type: 'width', width: w.value })}
                className={cx(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors duration-150',
                  state.width === w.value
                    ? 'bg-indigo-500 text-white'
                    : 'text-secondary hover:text-strong',
                )}
              >
                {t(w.label)}
              </button>
            ))}
          </div>

          <div className="ms-auto flex items-center gap-1">
            <button
              type="button"
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
              disabled={!canUndo(state)}
              onClick={() => dispatch({ type: 'undo' })}
              className="flex h-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-9 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-black/5 hover:text-strong disabled:opacity-35 dark:hover:bg-white/10"
            >
              <Undo2 className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Redo"
              title="Redo (Ctrl+Shift+Z)"
              disabled={!canRedo(state)}
              onClick={() => dispatch({ type: 'redo' })}
              className="flex h-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-9 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-black/5 hover:text-strong disabled:opacity-35 dark:hover:bg-white/10"
            >
              <Redo2 className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
            </button>
          </div>
        </div>
      )}

      <div className="relative overflow-hidden rounded-2xl border border-black/10 bg-white/70 dark:border-white/10 dark:bg-neutral-950/50">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${pageWidth} ${pageHeight}`}
          role="img"
          aria-label={
            empty ? t('l6.ink.emptyPage') : `${t('l6.ink.page')}: ${state.strokes.length}`
          }
          className={cx(
            'block w-full select-none',
            readOnly
              ? 'cursor-default'
              : state.tool === 'select'
                ? 'cursor-default'
                : 'cursor-crosshair',
          )}
          style={{ touchAction: 'none', aspectRatio: `${pageWidth} / ${pageHeight}` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finish}
          onPointerCancel={finish}
        >
          {state.strokes.map((s) => {
            const moving = dragOffset && state.selection.includes(s.id)
            return (
              <path
                key={s.id}
                d={pathOf(s.points)}
                fill="none"
                stroke={s.color}
                strokeOpacity={s.kind === 'highlighter' ? 0.4 : 1}
                strokeWidth={s.width}
                strokeLinecap="round"
                strokeLinejoin="round"
                transform={moving ? `translate(${dragging.dx} ${dragging.dy})` : undefined}
              />
            )
          })}
          {live && (
            <path
              d={pathOf(live)}
              fill="none"
              stroke={state.color}
              strokeOpacity={liveStyle ? 0.4 : 1}
              strokeWidth={liveStyle ? state.width * 4 : state.width}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {selBox && (
            <rect
              x={selBox.x0 - 4 + (dragOffset ? dragging.dx : 0)}
              y={selBox.y0 - 4 + (dragOffset ? dragging.dy : 0)}
              width={selBox.x1 - selBox.x0 + 8}
              height={selBox.y1 - selBox.y0 + 8}
              rx={10}
              fill="rgba(99,102,241,0.06)"
              stroke="#6366f1"
              strokeWidth={1.5}
              strokeDasharray="6 5"
              pointerEvents="none"
            />
          )}
          {band && (
            <rect
              x={band.x0}
              y={band.y0}
              width={band.x1 - band.x0}
              height={band.y1 - band.y0}
              rx={6}
              fill="rgba(99,102,241,0.08)"
              stroke="#6366f1"
              strokeWidth={1}
              pointerEvents="none"
            />
          )}
        </svg>

        {empty && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-tertiary">
            {readOnly
              ? 'Nothing drawn on this page.'
              : 'Start writing or sketching here. Your strokes stay editable.'}
          </div>
        )}
      </div>

      {!readOnly && state.selection.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 text-xs text-secondary"
          role="toolbar"
          aria-label={t('l6.ink.select')}
        >
          <span>
            {state.selection.length === 1
              ? '1 stroke selected'
              : `${state.selection.length} strokes selected`}
          </span>
          <button
            type="button"
            onClick={() => dispatch({ type: 'duplicate-selection' })}
            className="flex items-center gap-1 rounded-lg px-2 py-1 transition-colors hover:bg-black/5 hover:text-strong dark:hover:bg-white/10"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden /> {t('l6.ink.duplicate')}
          </button>
          <button
            type="button"
            onClick={() => {
              const b = selBox
              if (b)
                dispatch({
                  type: 'scale-selection',
                  factor: 1.25,
                  cx: (b.x0 + b.x1) / 2,
                  cy: (b.y0 + b.y1) / 2,
                })
            }}
            className="rounded-lg px-2 py-1 transition-colors hover:bg-black/5 hover:text-strong dark:hover:bg-white/10"
          >
            {t('l6.ink.larger')}
          </button>
          <button
            type="button"
            onClick={() => {
              const b = selBox
              if (b)
                dispatch({
                  type: 'scale-selection',
                  factor: 0.8,
                  cx: (b.x0 + b.x1) / 2,
                  cy: (b.y0 + b.y1) / 2,
                })
            }}
            className="rounded-lg px-2 py-1 transition-colors hover:bg-black/5 hover:text-strong dark:hover:bg-white/10"
          >
            {t('l6.ink.smaller')}
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: 'delete-selection' })}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-rose-500 transition-colors hover:bg-rose-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> {t('l6.ink.delete')}
          </button>
        </div>
      )}

      <div className="sr-only" role="status" aria-live="polite">
        {announce}
      </div>
    </div>
  )
}

/** Download helper shared by pages: SVG markup for the pad's strokes. */
export function inkToSvg(strokes: InkStroke[], width = 1000, height = 640): string {
  return strokesToSvg(strokes, width, height)
}
