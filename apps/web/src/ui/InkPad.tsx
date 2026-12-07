'use client'

/**
 * InkPad — Shared HTML5 Canvas handwriting and sketching component.
 *
 * Supports touch, mouse, and stylus pointer inputs with high-DPI scaling,
 * stroke history undo, custom pen widths, and PNG export.
 *
 * The shape tool (spec 18.01 INK-003) is off by default: with it on, a stroke that
 * stops moving for 400 ms is offered to the recogniser, and only if the stroke is
 * within 15 percent of a line, box, ellipse or triangle does the pad replace it
 * with the clean outline. The freehand stroke stays one undo away, because the
 * snapshot with the learner's own hand is pushed before the clean shape is drawn.
 */
import { useEffect, useRef, useState, useCallback } from 'react'
import { Eraser, RotateCcw, PenTool, Shapes } from 'lucide-react'
import { SHAPE_HOLD_MS, recogniseShape } from '@learning-hub/core/ink/shapes'
import { inkColours } from './ink-palette'

export interface InkPadProps {
  initialDataUrl?: string
  onChange?: (dataUrl: string) => void
  height?: number
  readOnly?: boolean
  className?: string
  placeholder?: string
}

/**
 * This pad's surface is a fixed dark ink panel (`bg-neutral-900`, in both modes): it is a place to
 * write, and the dark panel is what makes near-white ink read. So it takes the dark half of the
 * shared palette, always. The light half belongs to `VectorInkPad`, whose surface follows the page.
 */
const COLORS = inkColours('dark')

const WIDTHS = [
  { label: 'Fine', value: 2 },
  { label: 'Medium', value: 4 },
  { label: 'Thick', value: 8 },
]

export function InkPad({
  initialDataUrl,
  onChange,
  height = 280,
  readOnly = false,
  className = '',
  placeholder = 'Draw your diagram or write your answer here…',
}: InkPadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [color, setColor] = useState(COLORS[0]!.value)
  const [lineWidth, setLineWidth] = useState(WIDTHS[1]!.value)
  const [history, setHistory] = useState<ImageData[]>([])
  const [hasContent, setHasContent] = useState(Boolean(initialDataUrl))
  /** Shape recognition is a setting and it is off until asked for (INK-003 rule 1). */
  const [shapeMode, setShapeMode] = useState(false)
  /** Points of the stroke in progress, in canvas units, for the recogniser. */
  const pointsRef = useRef<{ x: number; y: number; p: number; t: number }[]>([])
  /** The canvas before this stroke started, so a recognised shape can replace the freehand one. */
  const baseRef = useRef<ImageData | null>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const notifyChange = useCallback(() => {
    if (!onChange || !canvasRef.current) return
    const dataUrl = canvasRef.current.toDataURL('image/png')
    onChange(dataUrl)
  }, [onChange])

  // Setup canvas resolution and background
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (initialDataUrl) {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, height)
        setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)])
        setHasContent(true)
      }
      img.src = initialDataUrl
    } else {
      setHistory([ctx.getImageData(0, 0, canvas.width, canvas.height)])
    }
  }, [height, initialDataUrl])

  /** Clear a pending hold, so a stroke that keeps moving never becomes a shape. */
  const cancelHold = useCallback(() => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
  }, [])

  /**
   * Try to recognise the stroke in progress once it has been still for the hold time. A refusal changes
   * nothing at all: the freehand stroke stays exactly as drawn (INK-003 rule 2).
   */
  const applyShape = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const base = baseRef.current
    if (!canvas || !ctx || !base) return
    const shape = recogniseShape(pointsRef.current)
    if (!shape) return

    // The freehand stroke becomes the previous undo step, so undo goes back to the learner's hand.
    const freehand = ctx.getImageData(0, 0, canvas.width, canvas.height)
    setHistory((prev) => [...prev.slice(-20), freehand])

    ctx.putImageData(base, 0, 0)
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const [first, ...rest] = shape.points
    if (!first) return
    ctx.moveTo(first.x, first.y)
    for (const point of rest) ctx.lineTo(point.x, point.y)
    ctx.stroke()
    notifyChange()
  }, [color, lineWidth, notifyChange])

  /** Restart the hold timer; called on every move while the shape tool is on. */
  const scheduleHold = useCallback(() => {
    cancelHold()
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null
      applyShape()
    }, SHAPE_HOLD_MS)
  }, [applyShape, cancelHold])

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.setPointerCapture(e.pointerId)
    setIsDrawing(true)
    setHasContent(true)

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth

    // Keep what the canvas looked like before this stroke: a recognised shape replaces this stroke and
    // nothing else, and the freehand version has to survive as the previous undo step (INK-003 rule 3).
    baseRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height)
    pointsRef.current = [{ x, y, p: e.pressure || 0.5, t: 0 }]
    if (shapeMode) scheduleHold()
  }

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || readOnly) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    ctx.lineTo(x, y)
    ctx.stroke()
    pointsRef.current.push({ x, y, p: e.pressure || 0.5, t: pointsRef.current.length * 8 })
    // The hold is "stopped moving", not "held anywhere": every move restarts the wait.
    if (shapeMode) scheduleHold()
  }

  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || readOnly) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    try {
      canvas.releasePointerCapture(e.pointerId)
    } catch {
      // pointer capture might already be released
    }
    setIsDrawing(false)
    cancelHold()
    baseRef.current = null
    pointsRef.current = []
    ctx.closePath()

    // Save history state for undo
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height)
    setHistory((prev) => [...prev.slice(-20), snapshot])
    notifyChange()
  }

  const handleUndo = () => {
    if (readOnly || history.length <= 1) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const nextHistory = history.slice(0, -1)
    const previous = nextHistory[nextHistory.length - 1]
    if (previous) {
      ctx.putImageData(previous, 0, 0)
      setHistory(nextHistory)
      notifyChange()
    }
  }

  const handleClear = () => {
    if (readOnly) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasContent(false)
    const emptyState = ctx.getImageData(0, 0, canvas.width, canvas.height)
    setHistory([emptyState])
    notifyChange()
  }

  return (
    <div
      className={`relative rounded-xl border border-neutral-700/60 bg-neutral-900 p-2 overflow-hidden shadow-inner ${className}`}
    >
      <div className="relative w-full" style={{ height }}>
        <canvas
          ref={canvasRef}
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          style={{ height, touchAction: 'none' }}
          className="w-full cursor-crosshair rounded-lg bg-neutral-900/80"
        />

        {!hasContent && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-tertiary">
            <span className="flex items-center gap-1.5 opacity-60">
              <PenTool className="h-3.5 w-3.5" />
              {placeholder}
            </span>
          </div>
        )}
      </div>

      {!readOnly && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800/80 pt-2 text-xs">
          {/* Colors */}
          <div className="flex items-center gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                style={{ backgroundColor: c.value }}
                className={`h-6 w-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 rounded-full transition-transform ${
                  color === c.value
                    ? 'scale-125 ring-2 ring-indigo-400 ring-offset-2 ring-offset-neutral-900'
                    : 'opacity-70 hover:opacity-100'
                }`}
                title={c.label}
              />
            ))}
          </div>

          {/* Widths */}
          <div className="flex items-center gap-1 rounded-md bg-neutral-800/60 p-0.5">
            {WIDTHS.map((w) => (
              <button
                key={w.value}
                type="button"
                onClick={() => setLineWidth(w.value)}
                className={`rounded px-2 py-0.5 text-11 font-medium transition-colors ${
                  lineWidth === w.value
                    ? 'bg-indigo-600 text-white'
                    : 'text-tertiary hover:text-neutral-200'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                cancelHold()
                setShapeMode((on) => !on)
              }}
              aria-pressed={shapeMode}
              className={`flex items-center gap-1 rounded px-2 py-1 text-11 transition-colors ${
                shapeMode
                  ? 'bg-indigo-600 text-white'
                  : 'text-tertiary hover:bg-neutral-800 hover:text-neutral-200'
              } h-6 [@media(pointer:coarse)]:min-h-11`}
              title="Tidy a rough line, box, circle or triangle: draw it and hold still"
            >
              <Shapes className="h-3 w-3" />
              Shapes
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length <= 1}
              className="flex items-center gap-1 rounded px-2 py-1 text-11 text-tertiary hover:bg-neutral-800 hover:text-neutral-200 disabled:opacity-40 h-6 [@media(pointer:coarse)]:min-h-11"
              title="Undo stroke"
            >
              <RotateCcw className="h-3 w-3" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={!hasContent}
              className="flex items-center gap-1 rounded px-2 py-1 text-11 text-tertiary hover:bg-neutral-800 hover:text-danger-text disabled:opacity-40 h-6 [@media(pointer:coarse)]:min-h-11"
              title="Clear canvas"
            >
              <Eraser className="h-3 w-3" />
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
