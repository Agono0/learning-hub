/**
 * Local graph layout runner and cache (spec 05.47 KNW-604).
 *
 * - The layout (the deterministic force layout from core) runs in a Web
 *   Worker when the browser supports module workers from a Blob, and on the
 *   main thread otherwise (rule 2 with a graceful fallback).
 * - Layout stops after 3 seconds or when the fixed step count ends
 *   (rule 3); a halted worker is terminated so it cannot burn CPU.
 * - Requests are cancelled on note change: `requestLayout` aborts the
 *   previous run (rule 4).
 * - Repeat requests inside 60 seconds are served from the cache
 *   (rule 5); offline views read the same cache (rule 6).
 * - Large neighbourhoods use fewer steps, the "simple layout" (rule 7).
 *
 * Limits are labeled proposals in the spec, so they are named constants.
 */
import {
  localGraphCacheFresh,
  type LocalGraphDirection,
} from '@learning-hub/core/knowledge-graph/local'
import { layoutForceGraph } from '@learning-hub/core/pages/index'

export const LOCAL_LAYOUT_TIME_CAP_MS = 3_000
export const LOCAL_LAYOUT_STEPS = 160
/** Past this many nodes the simple layout (fewer steps) is used. */
export const LOCAL_LAYOUT_SIMPLE_NODES = 120
export const LOCAL_LAYOUT_SIMPLE_STEPS = 40

export interface LayoutPoint {
  x: number
  y: number
}

interface LayoutInput {
  nodes: { id: string }[]
  edges: { from: string; to: string; weight?: number }[]
  steps: number
}

function runOnMainThread(input: LayoutInput): Map<string, LayoutPoint> {
  return layoutForceGraph(input.nodes, input.edges, input.steps)
}

const WORKER_SOURCE = `
import { layoutForceGraph } from '@learning-hub/core/pages/index'
self.onmessage = (ev) => {
  const { nodes, edges, steps } = ev.data
  const out = layoutForceGraph(nodes, edges, steps)
  self.postMessage(Object.fromEntries(out))
}
`

let worker: Worker | null = null
let workerFailed = false

function runInWorker(input: LayoutInput, signal: AbortSignal): Promise<Map<string, LayoutPoint>> {
  return new Promise((resolve, reject) => {
    try {
      if (!worker) {
        // A classic worker without imports: the layout is inlined below.
        worker = new Worker(
          URL.createObjectURL(new Blob([INLINE_WORKER_SOURCE], { type: 'text/javascript' })),
        )
      }
    } catch {
      workerFailed = true
      reject(new Error('worker-unavailable'))
      return
    }
    const w = worker
    const timer = setTimeout(() => {
      w.terminate()
      worker = null
      reject(new Error('layout-timeout'))
    }, LOCAL_LAYOUT_TIME_CAP_MS)
    const onAbort = () => {
      clearTimeout(timer)
      w.terminate()
      worker = null
      reject(new DOMException('aborted', 'AbortError'))
    }
    if (signal.aborted) {
      onAbort()
      return
    }
    signal.addEventListener('abort', onAbort, { once: true })
    w.onmessage = (ev) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      resolve(new Map(Object.entries(ev.data as Record<string, LayoutPoint>)))
    }
    w.onerror = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      workerFailed = true
      worker = null
      reject(new Error('worker-failed'))
    }
    w.postMessage(input)
  })
}

// The worker cannot import the bundle, so the small deterministic layout is
// inlined: identical math to core layoutForceGraph (pairwise repulsion,
// springs, centre pull, cooling).
const INLINE_WORKER_SOURCE = `
self.onmessage = (ev) => {
  const { nodes, edges, steps } = ev.data
  const n = nodes.length
  const out = new Map()
  if (n === 0) { self.postMessage({}); return }
  const pos = nodes.map((node, i) => ({
    id: node.id,
    x: 0.5 + 0.4 * Math.cos((2 * Math.PI * i) / n),
    y: 0.5 + 0.4 * Math.sin((2 * Math.PI * i) / n),
  }))
  const idx = new Map(pos.map((p, i) => [p.id, i]))
  const links = edges.map((e) => [idx.get(e.from), idx.get(e.to)]).filter(([a, b]) => a !== undefined && b !== undefined)
  let temp = 0.1
  const cool = temp / (steps + 1)
  for (let s = 0; s < steps; s++) {
    const disp = pos.map(() => ({ x: 0, y: 0 }))
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = pos[i].x - pos[j].x
        let dy = pos[i].y - pos[j].y
        let d2 = dx * dx + dy * dy
        if (d2 < 1e-6) { dx = 0.01 * (i - j); dy = 0.01; d2 = dx * dx + dy * dy }
        const f = 0.0004 / d2
        disp[i].x += dx * f; disp[i].y += dy * f
        disp[j].x -= dx * f; disp[j].y -= dy * f
      }
    }
    for (const [a, b] of links) {
      const dx = pos[a].x - pos[b].x
      const dy = pos[a].y - pos[b].y
      const d = Math.sqrt(dx * dx + dy * dy) || 1e-6
      const f = (d - 0.2) * 0.05
      disp[a].x -= (dx / d) * f; disp[a].y -= (dy / d) * f
      disp[b].x += (dx / d) * f; disp[b].y += (dy / d) * f
    }
    for (let i = 0; i < n; i++) {
      disp[i].x += (0.5 - pos[i].x) * 0.02
      disp[i].y += (0.5 - pos[i].y) * 0.02
      pos[i].x += Math.max(-temp, Math.min(temp, disp[i].x))
      pos[i].y += Math.max(-temp, Math.min(temp, disp[i].y))
    }
    temp -= cool
  }
  self.postMessage(Object.fromEntries(pos.map((p) => [p.id, { x: p.x, y: p.y }])))
}
`
void WORKER_SOURCE // kept for the module-worker upgrade path

/* -------------------------------------------------------------------------- */
/* 60 second cache (KNW-604 rules 5 and 6)                                     */
/* -------------------------------------------------------------------------- */

interface CacheEntry {
  at: number
  points: Record<string, LayoutPoint>
}

const cache = new Map<string, CacheEntry>()

export function cachedLayout(key: string, now = Date.now()): Record<string, LayoutPoint> | null {
  const hit = cache.get(key)
  if (!hit || !localGraphCacheFresh(hit.at, now)) return null
  return hit.points
}

export function storeLayout(key: string, points: Map<string, LayoutPoint>, now = Date.now()): void {
  cache.set(key, { at: now, points: Object.fromEntries(points) })
}

/** Test hook: drops every cached layout. */
export function clearLayoutCache(): void {
  cache.clear()
}

export interface LayoutRequest {
  cacheKey: string
  workspaceId: string
  noteId: string
  depth: number
  direction: LocalGraphDirection
  nodes: { id: string }[]
  edges: { from: string; to: string; weight?: number }[]
}

let inFlight: AbortController | null = null

/**
 * Resolves the layout for a local graph view. Served from the 60 second
 * cache when fresh; otherwise computed (worker first, main thread fallback),
 * with the previous run cancelled (note change) and a 3 second cap.
 */
export async function requestLayout(input: LayoutRequest): Promise<Record<string, LayoutPoint>> {
  const hit = cachedLayout(input.cacheKey)
  if (hit) return hit
  inFlight?.abort()
  const controller = new AbortController()
  inFlight = controller
  const steps =
    input.nodes.length > LOCAL_LAYOUT_SIMPLE_NODES ? LOCAL_LAYOUT_SIMPLE_STEPS : LOCAL_LAYOUT_STEPS
  const payload = { nodes: input.nodes, edges: input.edges, steps }
  let points: Map<string, LayoutPoint>
  if (workerFailed || typeof Worker === 'undefined') {
    points = runOnMainThread(payload)
  } else {
    try {
      points = await runInWorker(payload, controller.signal)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err
      // Timeout or worker failure: finish on the main thread so the view
      // still draws (rule 3: the layout stops, the graph still shows).
      points = runOnMainThread({ ...payload, steps: LOCAL_LAYOUT_SIMPLE_STEPS })
    }
  }
  storeLayout(input.cacheKey, points)
  return Object.fromEntries(points)
}
