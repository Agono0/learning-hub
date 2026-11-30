/**
 * Learning path and curriculum bottleneck reports (spec KNW-205, KNW-206, and
 * their detail entries KNW-1024 to KNW-1027).
 *
 * The shipped `knowledge-graph/traversal.ts` computes a path and ranks
 * bottlenecks, but it reads a missing mastery record as zero and lets a
 * prerequisite cycle fall out of the topological sort without saying so. This
 * module answers the detail rules instead: prerequisite links only, a cycle
 * reported before any ordering, unknown mastery kept apart from unmastered, a
 * named bottleneck threshold, and an accept step that creates plan items once.
 */

/** A concept is known at or above this mastery (proposal, matches traversal). */
export const MASTERY_THRESHOLD = 0.7

/** A concept is a bottleneck when it blocks more downstream concepts than this. */
export const BOTTLENECK_THRESHOLD = 3

export interface ConceptRecord {
  id: string
  title: string
  /** Mastery, or null when no mastery record exists. */
  mastery: number | null
  /** Estimated minutes to learn, or null when unknown. */
  effortMinutes: number | null
}

/** `from` is a prerequisite of `to`. Related links never order a step. */
export interface PrereqEdge {
  from: string
  to: string
}

export interface LearningPathStep {
  conceptId: string
  title: string
  /** 1 based position in the path. */
  position: number
  /** True when every prerequisite is mastered or comes earlier in the path. */
  prerequisitesSatisfied: boolean
  /** Unknown effort stays unknown rather than becoming zero. */
  effortMinutes: number | null
  skipped: boolean
}

export type LearningPathResult =
  | { status: 'forbidden' }
  | { status: 'cycle'; cycle: string[] }
  | {
      status: 'ok'
      steps: LearningPathStep[]
      /** Steps at or above the mastery threshold, collapsed in the report. */
      skipped: LearningPathStep[]
      /** Pages the report looked at, prerequisites plus the target. */
      considered: number
      note: { key: string } | null
    }

export interface PathInput {
  targetId: string
  concepts: readonly ConceptRecord[]
  prereqEdges: readonly PrereqEdge[]
  viewerCanRead: (conceptId: string) => boolean
}

function prereqMapOf(edges: readonly PrereqEdge[]): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const edge of edges) {
    const list = map.get(edge.to) ?? []
    list.push(edge.from)
    map.set(edge.to, list)
  }
  return map
}

/** The first prerequisite cycle reachable from a concept, in cycle order. */
export function findPrereqCycle(
  targetId: string,
  prereqMap: ReadonlyMap<string, readonly string[]>,
): string[] | null {
  const state = new Map<string, 0 | 1 | 2>()
  const stack: string[] = []
  const visit = (id: string): string[] | null => {
    const seen = state.get(id) ?? 0
    if (seen === 1) {
      const at = stack.indexOf(id)
      return stack.slice(at === -1 ? 0 : at)
    }
    if (seen === 2) return null
    state.set(id, 1)
    stack.push(id)
    for (const prereq of prereqMap.get(id) ?? []) {
      const found = visit(prereq)
      if (found) return found
    }
    stack.pop()
    state.set(id, 2)
    return null
  }
  return visit(targetId)
}

function ancestorsOf(
  targetId: string,
  prereqMap: ReadonlyMap<string, readonly string[]>,
): Set<string> {
  const seen = new Set<string>()
  const queue = [targetId]
  while (queue.length > 0) {
    const current = queue.shift()!
    for (const prereq of prereqMap.get(current) ?? []) {
      if (seen.has(prereq)) continue
      seen.add(prereq)
      queue.push(prereq)
    }
  }
  return seen
}

/** Prerequisite order, foundation first; ties broken by id so the report is stable. */
function orderConcepts(needed: ReadonlySet<string>, edges: readonly PrereqEdge[]): string[] {
  const inDegree = new Map<string, number>()
  const forward = new Map<string, string[]>()
  for (const id of needed) {
    inDegree.set(id, 0)
    forward.set(id, [])
  }
  for (const edge of edges) {
    if (!needed.has(edge.from) || !needed.has(edge.to)) continue
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1)
    forward.set(edge.from, [...(forward.get(edge.from) ?? []), edge.to])
  }
  const ready = [...needed].filter((id) => (inDegree.get(id) ?? 0) === 0).sort()
  const ordered: string[] = []
  while (ready.length > 0) {
    const current = ready.shift()!
    ordered.push(current)
    for (const next of forward.get(current) ?? []) {
      const left = (inDegree.get(next) ?? 0) - 1
      inDegree.set(next, left)
      if (left === 0) ready.push(next)
    }
    ready.sort()
  }
  return ordered
}

/**
 * The path report. A cycle is detected before any ordering and produces no
 * path; a target with no recorded prerequisite returns one step and says so; a
 * target the viewer cannot read is forbidden.
 */
export function computeLearningPath(input: PathInput): LearningPathResult {
  if (!input.viewerCanRead(input.targetId)) return { status: 'forbidden' }

  const prereqMap = prereqMapOf(input.prereqEdges)
  const cycle = findPrereqCycle(input.targetId, prereqMap)
  if (cycle) return { status: 'cycle', cycle }

  const conceptMap = new Map(input.concepts.map((concept) => [concept.id, concept]))
  const ancestors = ancestorsOf(input.targetId, prereqMap)
  const needed = new Set<string>([...ancestors, input.targetId])
  const considered = needed.size
  const ordered = orderConcepts(needed, input.prereqEdges)

  const mastered = (concept: ConceptRecord | undefined): boolean =>
    concept !== undefined && concept.mastery !== null && concept.mastery >= MASTERY_THRESHOLD

  const steps: LearningPathStep[] = []
  const skipped: LearningPathStep[] = []
  const placed = new Set<string>()
  for (const id of ordered) {
    const concept = conceptMap.get(id)
    if (!concept) continue
    const prereqs = prereqMap.get(id) ?? []
    const satisfied = prereqs.every((prereq) => {
      const record = conceptMap.get(prereq)
      return mastered(record) || placed.has(prereq)
    })
    const step: LearningPathStep = {
      conceptId: id,
      title: concept.title,
      position: steps.length + 1,
      prerequisitesSatisfied: satisfied,
      effortMinutes: concept.effortMinutes,
      skipped: mastered(concept),
    }
    if (step.skipped) {
      skipped.push({ ...step, position: 0 })
    } else {
      steps.push(step)
      placed.add(id)
    }
  }

  return {
    status: 'ok',
    steps,
    skipped,
    considered,
    note: ancestors.size === 0 ? { key: 'path.none-recorded' } : null,
  }
}

export interface PlanItem {
  conceptId: string
  position: number
}

export interface PlanState {
  items: readonly PlanItem[]
  locked: boolean
  lockReason?: string
}

export type AcceptResult =
  | { status: 'created'; items: PlanItem[]; added: number }
  | { status: 'locked'; key: string; params: { reason: string } }
  | { status: 'nothing'; added: 0 }

/**
 * Accepting a path writes ordinary plan items in path order. It is a proposal
 * until then, accepting twice adds nothing, skipped steps are left out, and a
 * locked plan creates nothing.
 */
export function acceptPath(result: LearningPathResult, plan: PlanState): AcceptResult {
  if (result.status !== 'ok') return { status: 'nothing', added: 0 }
  if (plan.locked) {
    return {
      status: 'locked',
      key: 'path.plan-locked',
      params: { reason: plan.lockReason ?? 'unknown' },
    }
  }
  const existing = new Set(plan.items.map((item) => item.conceptId))
  const added = result.steps
    .filter((step) => !existing.has(step.conceptId))
    .map((step, index) => ({ conceptId: step.conceptId, position: plan.items.length + index + 1 }))
  return { status: 'created', items: [...plan.items, ...added], added: added.length }
}

export interface BottleneckRow {
  conceptId: string
  title: string
  blockedCount: number
  masteredPrereqs: number
  unmasteredPrereqs: number
  /** Prerequisites with no mastery record, kept apart from unmastered. */
  unknownPrereqs: number
  /** Longest prerequisite chain from this concept to a blocked dependent. */
  chainDepth: number
  mastery: number | null
}

export interface BottleneckReport {
  rows: BottleneckRow[]
  threshold: number
  thresholdKey: string
  params: { threshold: number }
  /** Set when no concept has a mastery record, so the report is structural. */
  note: { key: string } | null
  /** Concepts in a prerequisite cycle, left out of every count. */
  cycleConcepts: string[]
}

/** Every concept that sits on a prerequisite cycle. */
export function cycleConcepts(
  conceptIds: readonly string[],
  edges: readonly PrereqEdge[],
): string[] {
  const prereqMap = prereqMapOf(edges)
  const onCycle = new Set<string>()
  for (const id of conceptIds) {
    const cycle = findPrereqCycle(id, prereqMap)
    if (cycle) for (const member of cycle) onCycle.add(member)
  }
  return [...onCycle].sort()
}

/**
 * Rank concepts that block more downstream concepts than the named threshold.
 * Ties order by the shorter chain, unknown mastery is not unmastered, and a
 * curriculum with no mastery records reports structural bottlenecks.
 */
export function diagnoseBottlenecks(input: {
  concepts: readonly ConceptRecord[]
  prereqEdges: readonly PrereqEdge[]
  threshold?: number
}): BottleneckReport {
  const threshold = input.threshold ?? BOTTLENECK_THRESHOLD
  const conceptMap = new Map(input.concepts.map((concept) => [concept.id, concept]))
  const inCycle = new Set(cycleConcepts([...conceptMap.keys()], input.prereqEdges))
  const forward = new Map<string, string[]>()
  const incoming = new Map<string, string[]>()
  for (const edge of input.prereqEdges) {
    forward.set(edge.from, [...(forward.get(edge.from) ?? []), edge.to])
    incoming.set(edge.to, [...(incoming.get(edge.to) ?? []), edge.from])
  }

  const rows: BottleneckRow[] = []
  for (const concept of input.concepts) {
    if (inCycle.has(concept.id)) continue
    const distances = new Map<string, number>()
    const queue: { id: string; depth: number }[] = (forward.get(concept.id) ?? [])
      .filter((id) => !inCycle.has(id))
      .map((id) => ({ id, depth: 1 }))
    while (queue.length > 0) {
      const { id, depth } = queue.shift()!
      if (distances.has(id)) continue
      distances.set(id, depth)
      for (const next of forward.get(id) ?? []) {
        if (!inCycle.has(next) && !distances.has(next)) queue.push({ id: next, depth: depth + 1 })
      }
    }
    const blockedCount = distances.size
    if (blockedCount <= threshold) continue
    const prereqs = (incoming.get(concept.id) ?? []).filter((id) => !inCycle.has(id))
    let masteredPrereqs = 0
    let unmasteredPrereqs = 0
    let unknownPrereqs = 0
    for (const prereqId of prereqs) {
      const record = conceptMap.get(prereqId)
      if (!record || record.mastery === null) unknownPrereqs += 1
      else if (record.mastery >= MASTERY_THRESHOLD) masteredPrereqs += 1
      else unmasteredPrereqs += 1
    }
    rows.push({
      conceptId: concept.id,
      title: concept.title,
      blockedCount,
      masteredPrereqs,
      unmasteredPrereqs,
      unknownPrereqs,
      chainDepth: Math.max(0, ...distances.values()),
      mastery: concept.mastery,
    })
  }

  rows.sort(
    (a, b) =>
      b.blockedCount - a.blockedCount ||
      a.chainDepth - b.chainDepth ||
      (a.conceptId < b.conceptId ? -1 : 1),
  )

  const noMastery = input.concepts.every((concept) => concept.mastery === null)
  return {
    rows,
    threshold,
    thresholdKey: 'bottleneck.threshold',
    params: { threshold },
    note: noMastery ? { key: 'bottleneck.no-mastery' } : null,
    cycleConcepts: [...inCycle].sort(),
  }
}

export type RowAction = 'open-concept' | 'start-review-deck' | 'add-to-plan'

export interface RowActionState {
  action: RowAction
  /** What the action will create, shown before it runs. */
  descriptionKey: string
  enabled: boolean
}

/**
 * Row actions. A viewer with no write access only gets open, a concept with no
 * cards says none exist and offers to create them, and add to plan creates one
 * item however often it is pressed.
 */
export function rowActions(input: {
  canWrite: boolean
  hasCards: boolean
  inPlan: boolean
}): RowActionState[] {
  const actions: RowActionState[] = [
    { action: 'open-concept', descriptionKey: 'bottleneck.action.open', enabled: true },
  ]
  if (input.hasCards) {
    actions.push({
      action: 'start-review-deck',
      descriptionKey: 'bottleneck.action.review-deck',
      enabled: true,
    })
  } else {
    actions.push({
      action: 'start-review-deck',
      descriptionKey: 'bottleneck.action.review-deck-empty',
      enabled: input.canWrite,
    })
  }
  if (input.canWrite) {
    actions.push({
      action: 'add-to-plan',
      descriptionKey: input.inPlan ? 'bottleneck.action.in-plan' : 'bottleneck.action.add-to-plan',
      enabled: !input.inPlan,
    })
  }
  return actions
}

/** A viewer without mastery access gets a read only report with a note in that column. */
export function reportAccess(input: { canReadMastery: boolean }): {
  readOnly: boolean
  masteryNote: { key: string } | null
} {
  return {
    readOnly: !input.canReadMastery,
    masteryNote: input.canReadMastery ? null : { key: 'bottleneck.mastery-unavailable' },
  }
}
