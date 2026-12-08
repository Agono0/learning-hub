'use client'

/**
 * Minimap (spec 05.46 KNW-591): the board in a corner. Nodes draw as
 * simple boxes (rule 5) with the viewport rectangle over them (rule 4);
 * a drag moves the viewport (rule 3). It can be hidden (rule 2) and
 * hides itself under 3 nodes (rule 7). Screen readers skip the drawing
 * and get a text summary instead (rule 8).
 */
import React, { useRef } from 'react'
import { contentBounds, type BoardRect, type Viewport } from './viewport'
import './canvas-lane-catalogs'

const MINIMAP_MIN_NODES = 3
const MAP_W = 160
const MAP_H = 120

export interface MinimapProps {
  t: (key: string, vars?: Record<string, string | number>) => string
  nodes: readonly { id: string; x: number; y: number; width: number; height: number }[]
  view: Viewport
  viewportSize: { width: number; height: number }
  onPan: (view: Viewport) => void
}

/** The minimap offers itself only with 3 or more nodes (rule 7). */
export function minimapVisible(nodeCount: number): boolean {
  return nodeCount >= MINIMAP_MIN_NODES
}

export function Minimap({ t, nodes, view, viewportSize, onPan }: MinimapProps) {
  const [hidden, setHidden] = React.useState(false)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const bounds = contentBounds(nodes)

  if (!minimapVisible(nodes.length)) return null
  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        className="absolute bottom-2 end-2 rounded border border-neutral-300 bg-white px-2 py-1 text-xs dark:border-neutral-700 dark:bg-neutral-900"
      >
        {t('canvas.minimap.show')}
      </button>
    )
  }
  if (!bounds) return null

  const scale = Math.min(MAP_W / Math.max(1, bounds.width), MAP_H / Math.max(1, bounds.height))
  const px = (x: number) => (x - bounds.x) * scale
  const py = (y: number) => (y - bounds.y) * scale
  const viewportRect: BoardRect = {
    x: px(view.x),
    y: py(view.y),
    width: (viewportSize.width / view.zoom) * scale,
    height: (viewportSize.height / view.zoom) * scale,
  }

  const dragTo = (e: React.PointerEvent) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return
    const mx = (e.clientX - rect.left) / scale + bounds.x
    const my = (e.clientY - rect.top) / scale + bounds.y
    onPan({
      ...view,
      x: mx - viewportSize.width / 2 / view.zoom,
      y: my - viewportSize.height / 2 / view.zoom,
    })
  }

  return (
    <div className="absolute bottom-2 end-2" data-testid="canvas-minimap">
      <div className="mb-1 flex justify-end">
        <button
          type="button"
          onClick={() => setHidden(true)}
          className="rounded border border-neutral-300 bg-white px-2 py-0.5 text-xs dark:border-neutral-700 dark:bg-neutral-900"
        >
          {t('canvas.minimap.hide')}
        </button>
      </div>
      {/* aria-hidden: screen readers get the summary below instead (rule 8). */}
      <svg
        ref={svgRef}
        width={MAP_W}
        height={MAP_H}
        aria-hidden="true"
        className="rounded border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"
        onPointerDown={(e) => {
          ;(e.target as Element).setPointerCapture?.(e.pointerId)
          dragTo(e)
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) dragTo(e)
        }}
      >
        {nodes.map((n) => (
          <rect
            key={n.id}
            x={px(n.x)}
            y={py(n.y)}
            width={Math.max(2, n.width * scale)}
            height={Math.max(2, n.height * scale)}
            fill="var(--text-tertiary)"
          />
        ))}
        <rect
          x={viewportRect.x}
          y={viewportRect.y}
          width={viewportRect.width}
          height={viewportRect.height}
          fill="none"
          stroke="var(--ac-text)"
          strokeWidth={1.5}
        />
      </svg>
      <p className="sr-only">
        {t('canvas.minimap.summary', { count: nodes.length, zoom: Math.round(view.zoom * 100) })}
      </p>
    </div>
  )
}
