/**
 * Force layout for the page graph view (Obsidian parity). Deterministic: nodes start on a circle in
 * input order, so the same graph always draws the same way and tests can pin it. No physics
 * library: pairwise repulsion, springs along edges and a pull to the centre, a fixed number of
 * steps with cooling. Cost is O(n^2 * steps), so callers cap `n` (the view keeps the best linked
 * 400 pages). Positions come back in the unit square.
 */
export interface LayoutNode {
  id: string
}
export interface LayoutEdge {
  from: string
  to: string
  weight?: number
}

export const GRAPH_VIEW_LIMIT = 400

export function layoutForceGraph(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  steps = 160,
): Map<string, { x: number; y: number }> {
  const n = nodes.length
  const out = new Map<string, { x: number; y: number }>()
  if (n === 0) return out
  if (n === 1) {
    out.set(nodes[0].id, { x: 0.5, y: 0.5 })
    return out
  }
  const index = new Map(nodes.map((node, i) => [node.id, i]))
  const px = new Float64Array(n)
  const py = new Float64Array(n)
  nodes.forEach((_, i) => {
    const angle = (2 * Math.PI * i) / n
    px[i] = Math.cos(angle)
    py[i] = Math.sin(angle)
  })
  const springs: Array<[number, number, number]> = []
  for (const e of edges) {
    const a = index.get(e.from)
    const b = index.get(e.to)
    if (a !== undefined && b !== undefined && a !== b)
      springs.push([a, b, Math.min(3, e.weight ?? 1)])
  }
  const ideal = 1.6 / Math.sqrt(n) + 0.15
  const dx = new Float64Array(n)
  const dy = new Float64Array(n)
  for (let step = 0; step < steps; step++) {
    const cool = 1 - step / steps
    dx.fill(0)
    dy.fill(0)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let vx = px[i] - px[j]
        let vy = py[i] - py[j]
        let d2 = vx * vx + vy * vy
        if (d2 < 1e-6) {
          // Two nodes on one point: nudge apart in a fixed direction.
          vx = 1e-3 * (((i + j) % 3) - 1 || 1)
          vy = 1e-3
          d2 = vx * vx + vy * vy
        }
        const push = (ideal * ideal) / d2
        dx[i] += vx * push
        dy[i] += vy * push
        dx[j] -= vx * push
        dy[j] -= vy * push
      }
    }
    for (const [a, b, w] of springs) {
      const vx = px[b] - px[a]
      const vy = py[b] - py[a]
      const d = Math.sqrt(vx * vx + vy * vy) || 1e-6
      const pull = ((d - ideal) / d) * 0.5 * w
      dx[a] += vx * pull
      dy[a] += vy * pull
      dx[b] -= vx * pull
      dy[b] -= vy * pull
    }
    for (let i = 0; i < n; i++) {
      dx[i] -= px[i] * 0.4
      dy[i] -= py[i] * 0.4
      const len = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 1e-9
      const move = Math.min(len, 0.1 * cool + 0.002)
      px[i] += (dx[i] / len) * move
      py[i] += (dy[i] / len) * move
    }
  }
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity
  for (let i = 0; i < n; i++) {
    minX = Math.min(minX, px[i])
    maxX = Math.max(maxX, px[i])
    minY = Math.min(minY, py[i])
    maxY = Math.max(maxY, py[i])
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1
  nodes.forEach((node, i) => {
    out.set(node.id, {
      x: 0.5 + (px[i] - (minX + maxX) / 2) / span,
      y: 0.5 + (py[i] - (minY + maxY) / 2) / span,
    })
  })
  return out
}
