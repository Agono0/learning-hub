/**
 * Alternate routes between two notes (spec 05.41 KNW-543).
 *
 * The shortest chain is KNW-541's job. This module offers up to three further
 * routes on request, and the rule that makes them useful is disjointness: an
 * alternate shares no middle note with any path already offered, so it is a
 * genuinely different way through the graph rather than the same corridor with
 * one note swapped.
 *
 *  1. up to 3 further paths are offered on request;
 *  2. an alternate shares no middle note with an earlier path;
 *  3. an alternate is longer than or equal to the shortest one;
 *  4. order is by length, then by the most recently updated note on the path;
 *  5. none is offered when no disjoint route exists, and the reason says so;
 *  6. the same limits as the shortest search apply: 8 hops and 5000 visited;
 *  7. each alternate is a plain node list, so the client can highlight it;
 *  8. nothing here is stored: selection is not saved.
 *
 * Pure: no clock, storage or network. The update times are passed in.
 */
import { MAX_PATH_STEPS } from '../pages/graph-analysis'
import type { LinkGraph } from '../pages/link-graph'

/**
 * KNW-541 rule 4 and KNW-543 rule 6: the search never goes further than this.
 *
 * One rule, two surfaces: this is the same hop limit the shortest search
 * enforces as `MAX_PATH_STEPS` in `../pages/graph-analysis`, so it is imported
 * rather than repeated. Two copies would drift silently - a route would be
 * truncated at one depth on the alternates surface and another on the
 * shortest-path surface, and nothing would fail.
 */
export const ALT_PATH_MAX_STEPS = MAX_PATH_STEPS
/** KNW-541 rule 5 and KNW-543 rule 6: the search stops after this many notes. */
export const ALT_PATH_VISITED_CAP = 5000
/** KNW-543 rule 1: up to three further routes. */
export const MAX_ALTERNATES = 3

export interface AlternatePath {
  /** The chain, endpoints included, in order. */
  nodes: string[]
  /** Number of hops, which is `nodes.length - 1`. */
  steps: number
}

export type AlternateReason =
  | 'ok'
  | 'none'
  /** The shortest route itself does not exist. */
  | 'unreachable'
  /** Every route found ran past the 8 hop cap. */
  | 'depth'
  /** The search hit the visited cap before it could answer. */
  | 'limit'
  /** Routes exist but every one of them shares a middle note with a path already offered. */
  | 'no-disjoint'

export interface AlternatePathsResult {
  paths: AlternatePath[]
  reason: AlternateReason
  /** How many notes the search visited in total, so a client can say a limit was hit. */
  visited: number
}

type Adjacency = Map<string, string[]>

const adjacencyOf = (graph: LinkGraph): Adjacency => {
  const map: Adjacency = new Map()
  for (const edge of graph.edges) {
    if (edge.from === edge.to) continue
    const out = map.get(edge.from)
    if (out) out.push(edge.to)
    else map.set(edge.from, [edge.to])
  }
  return map
}

interface SearchResult {
  nodes: string[] | null
  reason: 'found' | 'unreachable' | 'depth' | 'limit'
  visited: number
}

/**
 * Breadth-first shortest route from `from` to `to`, never entering a banned
 * note (rule 2) and never exceeding the hop or visited caps (rule 6). Breadth
 * first is what makes the first answer a shortest one (KNW-541 rule 1).
 */
function search(
  adjacency: Adjacency,
  from: string,
  to: string,
  banned: ReadonlySet<string>,
  maxSteps: number,
  visitedCap: number,
): SearchResult {
  if (from === to) return { nodes: [from], reason: 'found', visited: 1 }
  if (banned.has(from) || banned.has(to)) return { nodes: null, reason: 'unreachable', visited: 0 }
  const queue: { id: string; path: string[] }[] = [{ id: from, path: [from] }]
  const seen = new Set<string>([from])
  let visited = 1
  let sawDeeper = false
  while (queue.length > 0) {
    const current = queue.shift() as { id: string; path: string[] }
    if (current.path.length - 1 >= maxSteps) {
      sawDeeper = true
      continue
    }
    for (const next of adjacency.get(current.id) ?? []) {
      if (seen.has(next) || banned.has(next)) continue
      const path = [...current.path, next]
      if (next === to) return { nodes: path, reason: 'found', visited: visited + 1 }
      visited++
      if (visited > visitedCap) return { nodes: null, reason: 'limit', visited }
      seen.add(next)
      queue.push({ id: next, path })
    }
  }
  return { nodes: null, reason: sawDeeper ? 'depth' : 'unreachable', visited }
}

export interface AlternatePathsOptions {
  /** How many further routes to look for; capped at 3 (rule 1). */
  max?: number
  /** Update time per note id, epoch ms, used for the recency tie-break (rule 4). */
  updatedAt?: ReadonlyMap<string, number>
  maxSteps?: number
  visitedCap?: number
}

/** The middle notes of a path: everything except the two endpoints. */
export const middleOf = (path: AlternatePath): string[] => path.nodes.slice(1, -1)

/**
 * KNW-543: the shortest route first, then up to three alternates that share no
 * middle note with it or with each other. Every alternate is found by searching
 * again with the already used middle notes banned, so a returned alternate is
 * disjoint by construction rather than by a later filter.
 */
export function alternatePaths(
  graph: LinkGraph,
  from: string,
  to: string,
  options: AlternatePathsOptions = {},
): AlternatePathsResult {
  const max = Math.max(0, Math.min(options.max ?? MAX_ALTERNATES, MAX_ALTERNATES))
  // A note is its own route: no search, and nothing else to offer.
  if (from === to) return { paths: [{ nodes: [from], steps: 0 }], reason: 'ok', visited: 1 }
  const maxSteps = options.maxSteps ?? ALT_PATH_MAX_STEPS
  const visitedCap = options.visitedCap ?? ALT_PATH_VISITED_CAP
  const adjacency = adjacencyOf(graph)
  const updatedAt = options.updatedAt ?? new Map<string, number>()

  const used = new Set<string>()
  const paths: AlternatePath[] = []
  let visited = 0
  let reason: AlternateReason = 'ok'
  let first = true

  for (let i = 0; i <= max; i++) {
    if (i > 0 && paths.length === 0) break
    const found = search(adjacency, from, to, used, maxSteps, visitedCap)
    visited += found.visited
    if (found.reason === 'limit') {
      reason = 'limit'
      break
    }
    if (found.reason === 'depth') {
      reason = paths.length > 0 ? 'ok' : 'depth'
      break
    }
    if (!found.nodes) {
      // The first search failing means there is no route at all; a later one
      // failing means every remaining route shares a middle note (rule 5).
      reason = first ? 'unreachable' : 'no-disjoint'
      break
    }
    first = false
    const path: AlternatePath = { nodes: found.nodes, steps: found.nodes.length - 1 }
    for (const note of middleOf(path)) used.add(note)
    paths.push(path)
  }

  if (paths.length === 0) return { paths, reason, visited }
  // Rule 4: length first, then the most recently updated note on the path. The
  // shortest route is still first because nothing can be shorter than it, and
  // rule 3 holds because every path found later is at least as long.
  const recency = (path: AlternatePath): number =>
    path.nodes.reduce((best, id) => Math.max(best, updatedAt.get(id) ?? 0), 0)
  const ordered = [...paths].sort((a, b) => a.steps - b.steps || recency(b) - recency(a))
  const floor = ordered[0]?.steps ?? 0
  return {
    paths: ordered.filter((path) => path.steps >= floor),
    reason,
    visited,
  }
}
