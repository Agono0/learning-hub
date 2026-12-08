/**
 * @fileoverview Adaptive Knowledge Graph & Prerequisite Dependency Engine.
 *
 * Implements a Directed Acyclic Graph (DAG) for curriculum concepts and skills:
 * - Cycle detection and topological sort
 * - Prerequisite mastery checks
 * - Remedial learning pause logic: detects when failures in a root prerequisite
 *   must temporarily pause dependent units until prerequisite stability improves.
 */
import type { ConceptNode, PrerequisiteEdge } from './types'

export * from './types'

/**
 * Why a concept is blocked, as the facts rather than as a sentence (#7903). The client composes the
 * line from these in the reader's language, so no English is built here.
 */
export type RemedialBlock =
  | {
      code: 'masteryBelowBar'
      prerequisiteTitle: string
      masteryPercent: number
      requiredPercent: number
    }
  | { code: 'lapseSpike'; prerequisiteTitle: string; lapses: number }

export interface RemedialCheckResult {
  blocked: boolean
  conceptId: string
  remedialConceptId?: string
  /** Set when blocked, and the only thing the panel needs to say why. */
  blockedBy?: RemedialBlock
}

/**
 * Validates that an edge does not introduce a cycle into the graph.
 * Returns true if the graph remains a DAG, false if a cycle is created.
 */
export function willCreateCycle(edges: PrerequisiteEdge[], newEdge: PrerequisiteEdge): boolean {
  if (newEdge.from === newEdge.to) return true

  // BFS / DFS from newEdge.to searching for newEdge.from
  const adj = new Map<string, string[]>()
  for (const e of edges) {
    const list = adj.get(e.from) ?? []
    list.push(e.to)
    adj.set(e.from, list)
  }

  // If a path already exists from newEdge.to to newEdge.from, adding from->to creates a cycle
  const visited = new Set<string>()
  const queue: string[] = [newEdge.to]

  while (queue.length > 0) {
    const curr = queue.shift()!
    if (curr === newEdge.from) return true
    if (!visited.has(curr)) {
      visited.add(curr)
      const nexts = adj.get(curr) ?? []
      for (const n of nexts) {
        if (!visited.has(n)) queue.push(n)
      }
    }
  }

  return false
}

/**
 * Computes a topological ordering of concepts given the prerequisite edges.
 * Throws an error if the graph contains cycles.
 */
export function topologicalSort(nodes: ConceptNode[], edges: PrerequisiteEdge[]): string[] {
  const inDegree = new Map<string, number>()
  const adj = new Map<string, string[]>()

  for (const n of nodes) {
    inDegree.set(n.id, 0)
    adj.set(n.id, [])
  }

  for (const e of edges) {
    if (!inDegree.has(e.from)) inDegree.set(e.from, 0)
    if (!inDegree.has(e.to)) inDegree.set(e.to, 0)
    inDegree.set(e.to, (inDegree.get(e.to) ?? 0) + 1)

    const list = adj.get(e.from) ?? []
    list.push(e.to)
    adj.set(e.from, list)
  }

  const queue: string[] = []
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id)
  }

  const order: string[] = []
  while (queue.length > 0) {
    const curr = queue.shift()!
    order.push(curr)

    const nexts = adj.get(curr) ?? []
    for (const n of nexts) {
      const nextDeg = (inDegree.get(n) ?? 1) - 1
      inDegree.set(n, nextDeg)
      if (nextDeg === 0) queue.push(n)
    }
  }

  if (order.length < inDegree.size) {
    throw new Error('Knowledge graph contains cycles; cannot produce topological order.')
  }

  return order
}

/**
 * Evaluates whether a target concept should trigger a remedial learning pause
 * due to under-mastered prerequisites or recent lapse spikes in root concepts.
 *
 * @param targetConceptId - The concept the learner wants to practice.
 * @param nodes - Node list with current mastery and lapse statistics.
 * @param edges - Directed prerequisite relations (from -> to).
 * @param minMasteryThreshold - Minimum prerequisite mastery required (default 0.70).
 */
export function evaluateRemedialPause(
  targetConceptId: string,
  nodes: ConceptNode[],
  edges: PrerequisiteEdge[],
  minMasteryThreshold = 0.7,
): RemedialCheckResult {
  const nodeMap = new Map<string, ConceptNode>(nodes.map((n) => [n.id, n]))
  const directPrereqs = edges.filter((e) => e.to === targetConceptId).map((e) => e.from)

  for (const prereqId of directPrereqs) {
    const prereq = nodeMap.get(prereqId)
    if (!prereq) continue

    // Remedial trigger 1: Prerequisite mastery below minimum bar
    if (prereq.mastery < minMasteryThreshold) {
      return {
        blocked: true,
        conceptId: targetConceptId,
        remedialConceptId: prereqId,
        blockedBy: {
          code: 'masteryBelowBar',
          prerequisiteTitle: prereq.title,
          masteryPercent: Math.round(prereq.mastery * 100),
          requiredPercent: Math.round(minMasteryThreshold * 100),
        },
      }
    }

    // Remedial trigger 2: Recent lapse spike in prerequisite
    if (prereq.lapses >= 3) {
      return {
        blocked: true,
        conceptId: targetConceptId,
        remedialConceptId: prereqId,
        blockedBy: { code: 'lapseSpike', prerequisiteTitle: prereq.title, lapses: prereq.lapses },
      }
    }
  }

  return {
    blocked: false,
    conceptId: targetConceptId,
  }
}

export * from './spatial-constellation'
export * from './traversal'
export * from './schema-distillation'
export * from './insights'
export * from './compute-cache'
export * from './insight-export'
// Explicit re-exports: `monthKey` collides with tasks/worklog's monthKey at
// the package root (TS2308), so it stays importable only from './events'.
export {
  DELETED_ACTOR,
  LINK_EVENT_RETENTION_MS,
  GROWTH_STATS_MONTHS,
  foldExpiredEvents,
  logStart,
  graphAt,
  growthSeries,
  growthCsv,
  compareClusters,
  clusterLabel,
  type LinkEventKind,
  type LinkEvent,
  type MonthlyLinkCount,
  type HistoricalGraph,
  type GrowthPoint,
  type ClusterInfo,
  type ClusterChangeKind,
  type ClusterChange,
} from './events'
export * from './neighborhood'
export * from './local'
export * from './filter'
export * from './time-filter'
