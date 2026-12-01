/**
 * PLN-114 — the priority matrix as a derived view (spec 19.2).
 *
 * The four quadrants are computed from what a task already says (its priority and its deadline);
 * nothing about the matrix is stored on the task. A task can land in more than one quadrant, because
 * the rules are per quadrant and the author may write them that way. Dragging a task into a quadrant
 * rewrites the fields that quadrant stands for and says which fields changed, so the drag is a
 * normal edit the user can undo.
 */
import { DEADLINE_SOON_DAYS, deadlineUrgency } from './deadlines'
import { priorityRank } from './priority'
import type { TaskItem, TaskPriority } from './shared'

export const MATRIX_QUADRANTS = [
  'urgent-important',
  'not-urgent-important',
  'urgent-not-important',
  'neither',
] as const
export type MatrixQuadrant = (typeof MATRIX_QUADRANTS)[number]

/** One quadrant's own rule, so a task can match several quadrants (rule 2). */
export interface QuadrantRule {
  /** Priorities this quadrant takes. Undefined takes any priority. */
  priorities?: readonly TaskPriority[]
  /** Days until the deadline that still count as urgent here. Null means the date is ignored. */
  withinDays?: number | null
}

/** What "urgent" and "important" mean. Editable per the spec; these are the defaults. */
export interface MatrixRules {
  /** Days until the deadline that still count as urgent. Defaults to PLN-103's constant. */
  urgentWithinDays: number
  /** Priorities that make a task important. */
  importantPriorities: readonly TaskPriority[]
  /** Priorities that make a task urgent on their own, whatever its date. */
  urgentPriorities: readonly TaskPriority[]
  /**
   * Per-quadrant rules. When given, a task lands in every quadrant whose rule it matches, which is
   * how one task can appear in two quadrants. Left out, the four quadrants split the tasks.
   */
  quadrants?: Partial<Record<MatrixQuadrant, QuadrantRule>>
}

export const DEFAULT_MATRIX_RULES: MatrixRules = {
  urgentWithinDays: DEADLINE_SOON_DAYS,
  importantPriorities: ['high'],
  urgentPriorities: ['high'],
}

export const QUADRANT_TITLES: Record<MatrixQuadrant, string> = {
  'urgent-important': 'Urgent and important',
  'not-urgent-important': 'Important, not urgent',
  'urgent-not-important': 'Urgent, not important',
  neither: 'Neither',
}

type MatrixTask = Pick<TaskItem, 'id' | 'priority' | 'deadline' | 'isDone'>

/** Whether the task is urgent by its date or by its own priority. */
export function isUrgentUnderRules(task: MatrixTask, today: string, rules: MatrixRules): boolean {
  if (rules.urgentPriorities.includes(task.priority)) return true
  const urgency = deadlineUrgency({ deadline: task.deadline }, today)
  if (urgency === 'past' || urgency === 'today') return true
  if (urgency !== 'soon') return false
  return rules.urgentWithinDays >= DEADLINE_SOON_DAYS
}

/** Whether the task is important by its priority. */
export function isImportantUnderRules(task: MatrixTask, rules: MatrixRules): boolean {
  return rules.importantPriorities.includes(task.priority)
}

/** Whether a task matches one quadrant's own rule. */
export function matchesQuadrantRule(task: MatrixTask, today: string, rule: QuadrantRule): boolean {
  if (rule.priorities !== undefined && !rule.priorities.includes(task.priority)) return false
  if (rule.withinDays === undefined || rule.withinDays === null) return true
  const urgency = deadlineUrgency({ deadline: task.deadline }, today)
  if (urgency === 'past' || urgency === 'today') return true
  if (urgency !== 'soon') return false
  return rule.withinDays >= DEADLINE_SOON_DAYS
}

/**
 * Every quadrant the task belongs in. With per-quadrant rules a task matching two of them appears
 * in both (rule 2); with the defaults the four quadrants split the tasks between them.
 */
export function quadrantsOf(task: MatrixTask, today: string, rules: MatrixRules): MatrixQuadrant[] {
  if (rules.quadrants !== undefined)
    return MATRIX_QUADRANTS.filter((q) => {
      const rule = rules.quadrants?.[q]
      return rule !== undefined && matchesQuadrantRule(task, today, rule)
    })
  const urgent = isUrgentUnderRules(task, today, rules)
  const important = isImportantUnderRules(task, rules)
  const out: MatrixQuadrant[] = []
  if (urgent && important) out.push('urgent-important')
  if (important && !urgent) out.push('not-urgent-important')
  if (urgent && !important) out.push('urgent-not-important')
  if (!urgent && !important) out.push('neither')
  return out
}

export interface MatrixView<T extends MatrixTask> {
  quadrants: Array<{ quadrant: MatrixQuadrant; title: string; tasks: T[] }>
  /** Tasks hidden because they are done (rule 4). */
  hiddenDone: number
}

/** The four quadrants, in reading order. Done tasks are hidden unless asked for (rule 4). */
export function priorityMatrix<T extends MatrixTask>(
  tasks: readonly T[],
  today: string,
  rules: MatrixRules = DEFAULT_MATRIX_RULES,
  options: { includeDone?: boolean } = {},
): MatrixView<T> {
  const includeDone = options.includeDone ?? false
  let hiddenDone = 0
  const buckets = new Map<MatrixQuadrant, T[]>(MATRIX_QUADRANTS.map((q) => [q, []]))
  for (const task of tasks) {
    if (task.isDone && !includeDone) {
      hiddenDone += 1
      continue
    }
    for (const q of quadrantsOf(task, today, rules)) buckets.get(q)!.push(task)
  }
  return {
    quadrants: MATRIX_QUADRANTS.map((q) => ({
      quadrant: q,
      title: QUADRANT_TITLES[q],
      tasks: buckets.get(q)!,
    })),
    hiddenDone,
  }
}

export interface MatrixRewrite {
  /** The fields the drag would set. */
  patch: { priority: TaskPriority; deadline: string | null }
  /** What changed, in the words the screen shows (rule 3). */
  changes: string[]
}

/** The date a drag would set for a quadrant: today when it must be urgent, none otherwise. */
export function rewriteForQuadrant(
  task: MatrixTask,
  quadrant: MatrixQuadrant,
  today: string,
  rules: MatrixRules = DEFAULT_MATRIX_RULES,
): MatrixRewrite {
  const urgent = quadrant === 'urgent-important' || quadrant === 'urgent-not-important'
  const important = quadrant === 'urgent-important' || quadrant === 'not-urgent-important'
  const priority: TaskPriority = important
    ? (rules.importantPriorities[0] ?? 'high')
    : ((['none', 'low', 'medium', 'high'] as const).find(
        (p) => priorityRank(p) < Math.min(...rules.importantPriorities.map(priorityRank)),
      ) ?? 'none')
  const deadline = urgent ? today : null
  const changes: string[] = []
  if (task.priority !== priority) changes.push(`priority ${task.priority} → ${priority}`)
  if (task.deadline !== deadline)
    changes.push(`deadline ${task.deadline ?? 'none'} → ${deadline ?? 'none'}`)
  return { patch: { priority, deadline }, changes }
}
