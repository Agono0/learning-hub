/**
 * Collision-avoiding layout for percent-positioned diagram nodes (dual-coding workspace).
 * Nodes are centred on (x%, y%) with a width in percent and an estimated pixel height. When two
 * boxes overlap they are pushed apart along the axis of least penetration, then clamped inside the
 * container. Deterministic, pure, and bounded in iterations.
 */
export interface LayoutNodeInput {
  id: string
  x: number
  y: number
  width: number
}

export interface LayoutNodeOutput {
  id: string
  x: number
  y: number
  width: number
}

export interface LayoutOptions {
  /** Measured rendered heights by node id, in px; falls back to `nodeH`. */
  heights?: Readonly<Record<string, number>>
  /** Narrowest a node may be, in px, so a short label is never squeezed into a clipped sliver. */
  minWidthPx?: number
}

export function layoutNodes(
  nodes: readonly LayoutNodeInput[],
  containerW: number,
  containerH: number,
  nodeH: number,
  gap = 8,
  opts: LayoutOptions = {},
): LayoutNodeOutput[] {
  if (containerW <= 0 || containerH <= 0) return nodes.map((n) => ({ ...n }))
  const boxes = nodes.map((n) => {
    const w = Math.min(
      Math.max((n.width / 100) * containerW, opts.minWidthPx ?? 40, 40),
      containerW,
    )
    const h = Math.min(Math.max(opts.heights?.[n.id] ?? nodeH, nodeH), Math.max(containerH, nodeH))
    return { id: n.id, w, h, cx: (n.x / 100) * containerW, cy: (n.y / 100) * containerH }
  })
  const clamp = () => {
    for (const b of boxes) {
      b.cx = Math.min(Math.max(b.cx, b.w / 2), containerW - b.w / 2)
      b.cy = Math.min(Math.max(b.cy, b.h / 2), Math.max(containerH - b.h / 2, b.h / 2))
    }
  }
  clamp()
  for (let iter = 0; iter < 80; iter++) {
    let moved = false
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!
        const b = boxes[j]!
        const ox = (a.w + b.w) / 2 + gap - Math.abs(a.cx - b.cx)
        const oy = (a.h + b.h) / 2 + gap - Math.abs(a.cy - b.cy)
        if (ox <= 0 || oy <= 0) continue
        moved = true
        if (oy <= ox) {
          const dir = a.cy <= b.cy ? 1 : -1
          a.cy -= (dir * oy) / 2
          b.cy += (dir * oy) / 2
        } else {
          const dir = a.cx <= b.cx ? 1 : -1
          a.cx -= (dir * ox) / 2
          b.cx += (dir * ox) / 2
        }
      }
    }
    clamp()
    if (!moved) break
  }
  return boxes.map((b, i) => ({
    id: b.id,
    x: (b.cx / containerW) * 100,
    y: (b.cy / containerH) * 100,
    width: (b.w / containerW) * 100,
  }))
}

export function hasOverlap(
  out: readonly LayoutNodeOutput[],
  containerW: number,
  containerH: number,
  nodeH: number,
): boolean {
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      const a = out[i]!
      const b = out[j]!
      const aw = (a.width / 100) * containerW
      const bw = (b.width / 100) * containerW
      const dx = Math.abs(((a.x - b.x) / 100) * containerW)
      const dy = Math.abs(((a.y - b.y) / 100) * containerH)
      if (dx < (aw + bw) / 2 - 0.5 && dy < nodeH - 0.5) return true
    }
  }
  return false
}
