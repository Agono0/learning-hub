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
import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { usePageTheme } from '@/lib/use-page-theme'
import { inkColours, inkCounterpart } from './ink-palette'
import {
  ChevronLeft,
  ChevronRight,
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
  newInkIdPrefix,
  inkReducer,
  type InkTool,
} from '@learning-hub/core/ink/editor'
import {
  PEN_PATTERNS,
  dashArray,
  moveColorSlot,
  presetLimits,
  resolvePresets,
  validatePreset,
  widthAtPressure,
  type InkPreset,
  type PenPattern,
} from '@learning-hub/core/ink/presets'
import {
  selectionBox,
  strokesToSvg,
  type InkPoint,
  type InkStroke,
} from '@learning-hub/core/ink/index'
import { recogniseShape } from '@learning-hub/core/ink/shapes'
import { hoverPreview } from '@learning-hub/core/penhints/hover'
import {
  strokeWidth,
  type PointerKind,
  type PressureCurve,
} from '@learning-hub/core/penhints/pressure'
import { snapShape, undoSnape, type SnapShape } from '@learning-hub/core/penhints/shapes'
import {
  addSample,
  beginStroke,
  endStroke,
  initialFrameBudget,
  mayPersist,
  observeFrame,
  refinementLevel,
  type StrokeCapture,
} from '@learning-hub/core/ink/frame-budget'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from './cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--l6-learning-capture'

/** The longest preset name; the input limit and the error message both read this one value. */
const PRESET_NAME_MAX_CHARS = 40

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
  /**
   * The user's pen presets. When given, the preset strip replaces the fixed colors and sizes: picking a
   * preset sets the tool, color, width and pattern, and the active preset's color slots are the swatches.
   */
  presets?: InkPreset[]
  /** Called with the full preset list after the user reorders colors, saves a new preset or deletes one. */
  onPresetsChange?: (presets: InkPreset[], changed: InkPreset | null) => void
  /** This device's pressure curve, so a light pen and a firm pen reach the same width differently (HNG-001 rule 7). */
  penCurve?: PressureCurve
  /** Show the tool's size where a pen hovers (HNG-002). */
  hoverPreviewEnabled?: boolean
  /** Hold still to snap a stroke to a line, a box or a circle (HNG-003). */
  snapEnabled?: boolean
  /** Reduced motion: the hover preview is drawn without animating (HNG-002 rule 4). */
  reducedMotion?: boolean
  /** Every pointer kind the pad sees, so a pen test pad appears only after a pen has drawn (HNG-001 rule 5). */
  onPointerKind?: (kind: PointerKind) => void
  /** A layer drawn over the page, inside the same box as the drawing (ink regions, S6-Q). It owns its own pointer events. */
  overlay?: React.ReactNode
  /**
   * What the page may ask of the mounted pad. The pad owns the editor state and its history, so an
   * action that belongs to the document as a whole - clearing the page, which has to be one undo step
   * - goes through here rather than through a new stroke list the pad would treat as a fresh document.
   */
  apiRef?: React.RefObject<VectorInkPadHandle | null>
}

/** What a page can ask of a mounted pad. */
export interface VectorInkPadHandle {
  /** Remove every stroke as ONE history step, so the pad's own undo (toolbar button, Ctrl/Cmd+Z) restores them. */
  clear: () => void
}

/** Which of the three input kinds a pointer event is. A pen, a finger and a mouse behave differently. */
function pointerKindOf(e: { pointerType: string }): PointerKind {
  if (e.pointerType === 'pen') return 'pen'
  if (e.pointerType === 'touch') return 'touch'
  return 'mouse'
}

/**
 * The clean points for a shape the hold decided on, or null when the stroke stays as drawn.
 *
 * Two modules have to agree: `penhints/shapes` decides whether the hold was a shape at all and which
 * one, `ink/shapes` builds the clean outline inside its own 15 percent tolerance. When either
 * refuses, nothing changes, because tidying a deliberate squiggle edits the person's hand.
 */
function cleanShapeFor(points: readonly InkPoint[], shape: SnapShape): InkPoint[] | null {
  const clean = recogniseShape(points)
  if (clean === null) return null
  const agrees =
    (shape === 'line' && clean.kind === 'line') ||
    (shape === 'rectangle' && clean.kind === 'rectangle') ||
    (shape === 'circle' && clean.kind === 'ellipse')
  return agrees ? clean.points : null
}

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
/** A pen held flat marks wider than one held upright; at 90 degrees of tilt the line is this much wider. */
const TILT_WIDTH_GAIN = 0.8
/** A touch contact this wide (CSS px) is a palm or a fist, not a fingertip. */
const PALM_CONTACT_PX = 40
/** A palm often lands just before or after the pen; touches this soon after a pen lifts are ignored. */
const PALM_GRACE_MS = 500
/** `PointerEvent.button` for the eraser end of a stylus; `buttons` carries the same as bit 32. */
const ERASER_BUTTON = 5
const ERASER_BUTTONS_BIT = 32

/** How far a pen is tilted from upright, 0 to 90 degrees. Zero when the device reports no tilt. */
export function tiltDegrees(e: { tiltX?: number; tiltY?: number }): number {
  const x = Number.isFinite(e.tiltX) ? (e.tiltX as number) : 0
  const y = Number.isFinite(e.tiltY) ? (e.tiltY as number) : 0
  return Math.min(90, Math.hypot(x, y))
}

/** The width multiplier for a mean tilt: 1 upright, wider as the pen lies down. */
export function tiltWidthFactor(meanTilt: number): number {
  return 1 + TILT_WIDTH_GAIN * (Math.min(90, Math.max(0, meanTilt)) / 90)
}

/** True when the pointer is the eraser end of a stylus. */
export function isEraserEnd(e: {
  button?: number
  buttons?: number
  pointerType?: string
}): boolean {
  if (e.pointerType !== 'pen') return false
  return e.button === ERASER_BUTTON || ((e.buttons ?? 0) & ERASER_BUTTONS_BIT) !== 0
}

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
  presets: presetsProp,
  onPresetsChange,
  penCurve = 'normal',
  hoverPreviewEnabled = true,
  snapEnabled = true,
  reducedMotion = false,
  onPointerKind,
  overlay,
  apiRef,
}: VectorInkPadProps) {
  const [state, dispatch] = useReducer(inkReducer, initialStrokes ?? [], (s) =>
    initialInkState(s, { idPrefix: newInkIdPrefix() }),
  )

  useEffect(() => {
    if (!apiRef) return
    apiRef.current = { clear: () => dispatch({ type: 'clear' }) }
    return () => {
      apiRef.current = null
    }
  }, [apiRef])

  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  /** This surface follows the page (`bg-white/70 dark:bg-neutral-950/50`), so the pens do too. */
  const theme = usePageTheme()
  const colours = inkColours(theme)

  /**
   * The reducer opens on core's `#6366f1`, a light-surface indigo. When the page flips, the pen
   * follows it to the same colour's other half instead of drawing dark ink on a dark panel; a
   * document preset or an imported stroke is left exactly as it is.
   */
  useEffect(() => {
    const next = inkCounterpart(state.color, theme)
    if (next !== state.color) dispatch({ type: 'color', color: next })
  }, [theme, state.color])
  const svgRef = useRef<SVGSVGElement | null>(null)
  /** Points of the stroke being drawn. Held in a ref plus a state copy so the live path re-renders. */
  const [live, setLive] = useState<InkPoint[] | null>(null)
  const liveRef = useRef<InkPoint[] | null>(null)
  const startedAt = useRef(0)
  /** The pointer that owns the gesture in progress; every other pointer is a palm or a stray finger. */
  const activePointer = useRef<number | null>(null)
  const lastPenUp = useRef(Number.NEGATIVE_INFINITY)
  const tiltSum = useRef({ sum: 0, n: 0 })
  /** Set while the eraser end of a stylus is down; the tool to return to afterwards. */
  const eraserFrom = useRef<InkTool | null>(null)
  const [band, setBand] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const bandStart = useRef<{ x: number; y: number } | null>(null)
  const dragFrom = useRef<{ x: number; y: number } | null>(null)
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number } | null>(null)
  const [announce, setAnnounce] = useState('')
  const [presets, setPresets] = useState<InkPreset[]>(() => resolvePresets(presetsProp ?? []))
  const [activeId, setActiveId] = useState<string>(() => resolvePresets(presetsProp ?? [])[0]!.id)
  const hasPresets = presetsProp !== undefined
  const active = presets.find((p) => p.id === activeId) ?? presets[0]!
  /** True once a pointer reported real pen pressure, so a pressure preset is not shown as limited. */
  const [stylus, setStylus] = useState(false)
  /** Where a hovering pen is, for the tool preview (HNG-002). */
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null)
  /** The width the stroke being drawn is using, from its last point's pressure (HNG-001 rule 3). */
  const [liveWidth, setLiveWidth] = useState<number | null>(null)
  /** Pointer kinds already reported, so the parent hears each one once per session. */
  const reported = useRef<PointerKind[]>([])

  const notePointer = useCallback(
    (kind: PointerKind) => {
      if (reported.current.includes(kind)) return
      reported.current = [...reported.current, kind]
      onPointerKind?.(kind)
    },
    [onPointerKind],
  )

  /**
   * The width a stroke is drawn at. A pen's pressure shapes it through the one curve in
   * `penhints/pressure`; a mouse and a finger keep the constant width, so no input loses a feature.
   */
  const widthForPoints = useCallback(
    (points: readonly InkPoint[], pointerType: PointerKind): number => {
      const base = state.tool === 'highlighter' ? state.width * 4 : state.width
      if (pointerType !== 'pen' || !stylus) return base
      if (!hasPresets || !active.pressure.enabled) {
        // Without a preset the pad still answers to a pen: the spec's curve, this device's shape.
        const last = points[points.length - 1]
        return strokeWidth(base, last?.p ?? 0.5, 'pen', penCurve)
      }
      const last = points[points.length - 1]
      return widthAtPressure({ ...active, width: base }, last?.p ?? 0.5, penCurve)
    },
    [active, hasPresets, penCurve, state.tool, state.width, stylus],
  )
  const [newName, setNewName] = useState('')
  const [presetError, setPresetError] = useState(false)

  const applyPreset = useCallback((p: InkPreset) => {
    setActiveId(p.id)
    dispatch({ type: 'tool', tool: p.tool })
    dispatch({ type: 'color', color: p.colorSlots[0]! })
    dispatch({ type: 'width', width: p.tool === 'highlighter' ? p.width / 4 : p.width })
    dispatch({ type: 'pattern', pattern: p.pattern })
  }, [])

  // The first stroke uses the active preset, not the editor's built-in pen: apply it once on mount.
  const mountPreset = useRef(active)
  useEffect(() => {
    if (hasPresets) applyPreset(mountPreset.current)
    // Mount only: later picks come from the strip.
  }, [])

  // The parent loads presets after the first render; follow them, keeping the active one when it survives.
  const incoming = useRef(presetsProp)
  const emitted = useRef<InkPreset[] | null>(null)
  useEffect(() => {
    if (presetsProp === undefined || incoming.current === presetsProp) return
    incoming.current = presetsProp
    // The parent echoing back the list this pad just sent is not news: keep the tool, color and width.
    if (presetsProp === emitted.current) return
    const next = resolvePresets(presetsProp)
    setPresets(next)
    const keep = next.find((p) => p.id === activeId)
    applyPreset(keep ?? next[0]!)
    // Only the incoming list matters here; the active id is read as it was when the list arrived.
  }, [presetsProp, applyPreset])

  const changePresets = (next: InkPreset[], changed: InkPreset | null) => {
    emitted.current = next
    setPresets(next)
    onPresetsChange?.(next, changed)
  }
  const moveSlot = (from: number, to: number) => {
    const slots = moveColorSlot(active.colorSlots, from, to)
    if (slots.every((c, i) => c === active.colorSlots[i])) return
    const changed = { ...active, colorSlots: slots }
    changePresets(
      presets.map((p) => (p.id === active.id ? changed : p)),
      changed,
    )
    setAnnounce(t('l6.ink.colorMoved'))
  }
  const savePresetFromPen = () => {
    const id = `p${Date.now().toString(36)}`
    const slots = active.colorSlots.includes(state.color)
      ? [state.color, ...active.colorSlots.filter((c) => c !== state.color)]
      : [state.color, ...active.colorSlots].slice(0, 12)
    const checked = validatePreset({
      id,
      name: newName,
      tool: state.tool === 'highlighter' ? 'highlighter' : 'pen',
      pattern: state.pattern,
      width: state.tool === 'highlighter' ? state.width * 4 : state.width,
      colorSlots: slots,
      pressure: active.pressure,
      sort: presets.length,
    })
    if (!checked.ok) {
      setPresetError(true)
      return
    }
    setPresetError(false)
    setNewName('')
    changePresets([...presets, checked.preset], checked.preset)
    setActiveId(checked.preset.id)
  }
  const togglePressure = () => {
    const changed = {
      ...active,
      pressure: { ...active.pressure, enabled: !active.pressure.enabled },
    }
    changePresets(
      presets.map((p) => (p.id === active.id ? changed : p)),
      changed,
    )
  }
  const setPattern = (pattern: PenPattern) => {
    dispatch({ type: 'pattern', pattern })
    const changed = { ...active, pattern }
    changePresets(
      presets.map((p) => (p.id === active.id ? changed : p)),
      changed,
    )
  }

  // Notify the parent after each committed edit, skipping the very first render.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    // Rule 4: the render path never waits on storage while a stroke is open.
    if (capture.current && !mayPersist(capture.current)) return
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

  // IRQ-001: the drawing budget. One frame per pointer sample, the level the pad earned gates the
  // refinement pass at the end of a stroke, and nothing is pushed to the parent while a stroke is
  // still open (rule 4). The counters live in memory for the life of the page and are shown nowhere.
  const budget = useRef(initialFrameBudget())
  const capture = useRef<StrokeCapture | null>(null)
  const lastSampleAt = useRef(0)

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly) return
    // Palm rejection: one pointer owns a gesture, and a big or late touch around a pen is a hand.
    if (activePointer.current !== null && e.pointerId !== activePointer.current) return
    if (e.pointerType === 'touch') {
      const contact = Math.max(e.width || 0, e.height || 0)
      if (contact >= PALM_CONTACT_PX) return
      if (e.timeStamp - lastPenUp.current < PALM_GRACE_MS) return
    }
    activePointer.current = e.pointerId
    notePointer(pointerKindOf(e))
    setHover(null)
    e.currentTarget.setPointerCapture(e.pointerId)
    const { x, y } = toPage(e)
    let tool = state.tool
    if (isEraserEnd(e)) {
      // The eraser end of a stylus erases whatever tool is picked, then hands the tool back.
      if (tool !== 'stroke-eraser' && tool !== 'pixel-eraser') {
        eraserFrom.current = tool
        tool = 'stroke-eraser'
        dispatch({ type: 'tool', tool })
      }
    }
    tiltSum.current = { sum: 0, n: 0 }
    if (e.pointerType === 'pen' && tool !== 'stroke-eraser' && tool !== 'pixel-eraser') {
      tiltSum.current = { sum: tiltDegrees(e), n: 1 }
    }
    if (e.pointerType === 'pen' && e.pressure > 0 && e.pressure !== 0.5) setStylus(true)
    if (tool === 'pen' || tool === 'highlighter') {
      startedAt.current = e.timeStamp
      lastSampleAt.current = e.timeStamp
      // Rule 7: a finger and a pen take the same path; the source is recorded, never branched on.
      capture.current = beginStroke(e.pointerType === 'pen' ? 'pen' : 'finger')
      const p: InkPoint = { x, y, p: e.pressure > 0 ? e.pressure : 0.5, t: 0 }
      capture.current = addSample(capture.current, p)
      liveRef.current = [p]
      setLive([p])
      setLiveWidth(widthForPoints([p], pointerKindOf(e)))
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
    if (activePointer.current !== null && e.pointerId !== activePointer.current) return
    const { x, y } = toPage(e)
    const kind = pointerKindOf(e)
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
      // Rules 1 and 5: the stroke is drawn from the raw points as they arrive, and a frame that took
      // longer than the budget is counted here rather than shown to anyone.
      budget.current = observeFrame(budget.current, e.timeStamp - lastSampleAt.current).state
      lastSampleAt.current = e.timeStamp
      if (capture.current) capture.current = addSample(capture.current, next[next.length - 1]!)
      liveRef.current = next
      setLive(next)
      if (e.pointerType === 'pen') {
        tiltSum.current = { sum: tiltSum.current.sum + tiltDegrees(e), n: tiltSum.current.n + 1 }
      }
      setLiveWidth(widthForPoints(next, kind))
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
    } else {
      // A pen that reports hover gets a preview of the tool's size; a finger never hovers (HNG-002).
      const preview = hoverPreview(
        { enabled: hoverPreviewEnabled, reducedMotion },
        kind,
        state.width,
      )
      setHover(preview === null ? null : { x, y })
    }
  }

  const finish = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly) return
    // A palm lifting is not the end of the pen's stroke.
    if (activePointer.current !== null && e.pointerId !== activePointer.current) return
    activePointer.current = null
    if (e.pointerType === 'pen') lastPenUp.current = e.timeStamp
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Capture may already be released.
    }
    if (liveRef.current) {
      const pts = liveRef.current
      const kind = pointerKindOf(e)
      const width = widthForPoints(pts, kind)
      // Hold to snap (HNG-003). The decision and the drawn points both come from the module, so an
      // undo restores exactly what the hand drew.
      const held = snapEnabled ? snapShape([...pts], e.timeStamp - startedAt.current) : null
      const shape = held?.shape ?? null
      const drawn = held === null ? pts : undoSnape(pts)
      const clean = shape === null ? null : cleanShapeFor(drawn, shape)
      const newId = `${state.idPrefix}${state.nextId}`
      // Tilt: a pen laid over marks wider. Only a device that reports tilt changes the width.
      const { sum, n } = tiltSum.current
      const finalWidth = n > 0 && sum > 0 ? width * tiltWidthFactor(sum / n) : width
      // The stroke is refined once, here, and only as far as the level the budget allows (rule 6).
      // At `off` the drawn points are stored untouched.
      const ended = capture.current
        ? endStroke(capture.current, refinementLevel(budget.current))
        : null
      const stored = ended?.refined ?? drawn
      capture.current = null
      dispatch({ type: 'commit-stroke', points: stored, width: finalWidth })
      if (shape !== null && clean !== null) {
        dispatch({ type: 'replace-points', id: newId, points: clean })
        setAnnounce(t(`l6.ink.snap.${shape}`))
      }
      liveRef.current = null
      setLive(null)
      setLiveWidth(null)
    }
    if (dragFrom.current && state.tool === 'select' && dragOffset) {
      dispatch({ type: 'move-selection', dx: dragOffset.dx, dy: dragOffset.dy })
    }
    if (bandStart.current && band) {
      dispatch({ type: 'select-rect', rect: band })
    }
    if (eraserFrom.current) {
      dispatch({ type: 'tool', tool: eraserFrom.current })
      eraserFrom.current = null
    }
    tiltSum.current = { sum: 0, n: 0 }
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
        setAnnounce(t('l6.ink.selectionDeleted'))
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

          {hasPresets && (
            <div
              className="flex flex-wrap items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5"
              role="group"
              aria-label={t('l6.ink.presets')}
            >
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active.id === p.id}
                  onClick={() => applyPreset(p)}
                  className={cx(
                    'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors duration-150',
                    active.id === p.id
                      ? 'bg-indigo-500 text-white'
                      : 'text-secondary hover:text-strong',
                  )}
                >
                  {p.id === 'default' && p.name === 'Default'
                    ? t('l6.ink.presetDefault')
                    : p.id === 'highlighter' && p.name === 'Highlighter'
                      ? t('l6.ink.highlighter')
                      : p.name}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5" role="group" aria-label={t('l6.ink.colour')}>
            {(hasPresets
              ? active.colorSlots.map((value, i) => ({
                  value,
                  label: t('l6.ink.colourN', { n: i + 1, hex: value }),
                  n: i + 1,
                }))
              : colours.map((c, i) => ({ ...c, n: i + 1 }))
            ).map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.label}
                aria-label={c.label}
                aria-pressed={state.color === c.value}
                onClick={() => dispatch({ type: 'color', color: c.value })}
                style={{ backgroundColor: c.value }}
                className={cx(
                  'flex h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-8 items-center justify-center text-10 font-semibold text-black/60 rounded-lg transition-transform duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400',
                  state.color === c.value
                    ? 'scale-110 ring-2 ring-indigo-400 ring-offset-2 ring-offset-transparent'
                    : 'opacity-75 hover:opacity-100',
                )}
              >
                {hasPresets ? c.n : null}
              </button>
            ))}
            {hasPresets && (
              <span className="flex items-center">
                <button
                  type="button"
                  aria-label={t('l6.ink.colourEarlier')}
                  title={t('l6.ink.colourEarlier')}
                  disabled={active.colorSlots.indexOf(state.color) <= 0}
                  onClick={() => {
                    const i = active.colorSlots.indexOf(state.color)
                    moveSlot(i, i - 1)
                  }}
                  className="flex h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-6 items-center justify-center rounded-md text-secondary hover:bg-black/5 disabled:opacity-35 dark:hover:bg-white/10"
                >
                  <ChevronLeft className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={t('l6.ink.colourLater')}
                  title={t('l6.ink.colourLater')}
                  disabled={(() => {
                    const i = active.colorSlots.indexOf(state.color)
                    return i < 0 || i >= active.colorSlots.length - 1
                  })()}
                  onClick={() => {
                    const i = active.colorSlots.indexOf(state.color)
                    moveSlot(i, i + 1)
                  }}
                  className="flex h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-6 items-center justify-center rounded-md text-secondary hover:bg-black/5 disabled:opacity-35 dark:hover:bg-white/10"
                >
                  <ChevronRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
                </button>
              </span>
            )}
          </div>

          {hasPresets && (
            <>
              <div
                className="flex items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5"
                role="group"
                aria-label={t('l6.ink.pattern')}
              >
                {PEN_PATTERNS.map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    aria-pressed={state.pattern === pt}
                    onClick={() => setPattern(pt)}
                    className={cx(
                      'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors duration-150',
                      state.pattern === pt
                        ? 'bg-indigo-500 text-white'
                        : 'text-secondary hover:text-strong',
                    )}
                  >
                    {t(`l6.ink.pattern.${pt}`)}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-xs text-secondary py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="checkbox"
                  checked={active.pressure.enabled}
                  onChange={togglePressure}
                />
                {t('l6.ink.pressure')}
                {presetLimits(active, { pressure: stylus }).pressureLimited && (
                  <span className="text-tertiary">({t('l6.ink.pressureLimited')})</span>
                )}
              </label>
              <form
                className="flex items-center gap-1"
                onSubmit={(e) => {
                  e.preventDefault()
                  savePresetFromPen()
                }}
              >
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={PRESET_NAME_MAX_CHARS}
                  aria-label={t('l6.ink.presetName')}
                  aria-invalid={presetError}
                  placeholder={t('l6.ink.presetName')}
                  className="h-8 w-32 rounded-lg border border-black/10 bg-transparent px-2 text-xs dark:border-white/10"
                />
                <button
                  type="submit"
                  className="rounded-lg px-2 py-1 text-xs text-secondary hover:bg-black/5 hover:text-strong dark:hover:bg-white/10"
                >
                  {t('l6.ink.presetSave')}
                </button>
              </form>
              {presetError && (
                <span role="alert" className="text-xs text-danger-text">
                  {t('l6.ink.presetError', { max: PRESET_NAME_MAX_CHARS })}
                </span>
              )}
            </>
          )}

          <div
            className="flex items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5"
            role="group"
            aria-label={t('l6.ink.penSize')}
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
              aria-label={t('l6.ink.undo')}
              title="Undo (Ctrl+Z)"
              disabled={!canUndo(state)}
              onClick={() => dispatch({ type: 'undo' })}
              className="flex h-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-9 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-black/5 hover:text-strong disabled:opacity-35 dark:hover:bg-white/10"
            >
              <Undo2 className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
            </button>
            <button
              type="button"
              aria-label={t('l6.ink.redo')}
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
                strokeDasharray={
                  s.pattern ? (dashArray(s.pattern, s.width) ?? undefined) : undefined
                }
                strokeLinecap="round"
                strokeLinejoin="round"
                transform={moving ? `translate(${dragging.dx} ${dragging.dy})` : undefined}
              />
            )
          })}
          {live && (
            <path
              data-testid="ink-live-stroke"
              data-width={liveWidth ?? undefined}
              d={pathOf(live)}
              fill="none"
              stroke={state.color}
              strokeOpacity={liveStyle ? 0.4 : 1}
              strokeWidth={liveWidth ?? (liveStyle ? state.width * 4 : state.width)}
              strokeDasharray={dashArray(state.pattern, state.width) ?? undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {hover && (
            <circle
              data-testid="ink-hover-preview"
              cx={hover.x}
              cy={hover.y}
              r={Math.max(2, state.width / 2)}
              fill="none"
              stroke="var(--ac-text)"
              strokeOpacity={0.4}
              strokeWidth={1.5}
              pointerEvents="none"
              aria-hidden
            />
          )}
          {selBox && (
            <rect
              x={selBox.x0 - 4 + (dragOffset ? dragging.dx : 0)}
              y={selBox.y0 - 4 + (dragOffset ? dragging.dy : 0)}
              width={selBox.x1 - selBox.x0 + 8}
              height={selBox.y1 - selBox.y0 + 8}
              rx={10}
              fill="var(--ac-mid)"
              fillOpacity={0.06}
              stroke="var(--ac-text)"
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
              fill="var(--ac-mid)"
              fillOpacity={0.08}
              stroke="var(--ac-text)"
              strokeWidth={1}
              pointerEvents="none"
            />
          )}
        </svg>
        {overlay}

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
            className="flex items-center gap-1 rounded-lg px-2 py-1 transition-colors hover:bg-black/5 hover:text-strong dark:hover:bg-white/10 h-6 [@media(pointer:coarse)]:min-h-11"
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
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-rose-500 transition-colors hover:bg-rose-500/10 h-6 [@media(pointer:coarse)]:min-h-11"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> {t('l6.ink.delete')}
          </button>
        </div>
      )}

      <div className="sr-only" role="status" aria-live="polite" data-testid="ink-announce">
        {announce}
      </div>
    </div>
  )
}

/** Download helper shared by pages: SVG markup for the pad's strokes. */
export function inkToSvg(strokes: InkStroke[], width = 1000, height = 640): string {
  return strokesToSvg(strokes, width, height)
}
