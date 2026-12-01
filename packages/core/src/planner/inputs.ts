/**
 * The inputs a daily plan is built from (spec 08 AMB-500). Pure rules: due
 * reviews, tasks with a date, fixed calendar events and a capacity in minutes,
 * assembled into the numbers the plan shows.
 *
 * Only these four inputs move the plan (rule 1). A review that is due but has no
 * card loaded still costs minutes, and the plan says the figure is an estimate
 * (rule 1). Over capacity warns instead of dropping work (rule 4), and a day with
 * nothing in it gets suggestions, not a fabricated schedule (rule 7).
 */

/** Rule 4: the capacity the plan starts from, and the range the user may set. */
export const DEFAULT_CAPACITY_MINUTES = 120
export const MIN_CAPACITY_MINUTES = 30
export const MAX_CAPACITY_MINUTES = 600

/** Rule 4: a plan more than twenty percent over capacity warns. */
export const OVER_CAPACITY_RATIO = 1.2

/** Rule 1: minutes one due review costs when no card was loaded to measure it. */
export const REVIEW_ESTIMATE_MINUTES = 2

/** Rule 2: how far ahead a due date still counts as due work. */
export const DEFAULT_HORIZON_DAYS = 7

export interface DueReviews {
  count: number
  /** Measured minutes, when the cards were loaded. Absent means the plan estimates. */
  measuredMinutes?: number
}

export interface PlanTaskInput {
  id: string
  /** Local date key, `yyyy-mm-dd`, when the task is due. */
  dueDate?: string
  /** Rule 2: a task the user marked today enters the plan without a due date. */
  markedToday?: boolean
  estimateMinutes: number
}

export interface FixedEventInput {
  title: string
  startMinute: number
  endMinute: number
}

export interface PlanInputs {
  /** Local date key of the day being planned. */
  day: string
  reviews: DueReviews
  tasks: readonly PlanTaskInput[]
  events: readonly FixedEventInput[]
  /** Rule 4: the user's capacity; unset or out of range falls back to the default. */
  capacityMinutes?: number
}

/** Rule 4: capacity is kept between thirty and six hundred minutes. */
export function clampCapacity(minutes?: number): number {
  if (minutes === undefined || !Number.isFinite(minutes)) return DEFAULT_CAPACITY_MINUTES
  return Math.min(MAX_CAPACITY_MINUTES, Math.max(MIN_CAPACITY_MINUTES, Math.round(minutes)))
}

function dayKeyPlus(day: string, days: number): string {
  const base = Date.parse(`${day}T00:00:00Z`)
  if (Number.isNaN(base)) return day
  return new Date(base + days * 86_400_000).toISOString().slice(0, 10)
}

/**
 * Rule 2: a task enters the plan when it is marked today or due inside the
 * horizon. Work already past its date counts as due, so it is not lost.
 */
export function taskEntersPlan(
  task: PlanTaskInput,
  day: string,
  horizonDays = DEFAULT_HORIZON_DAYS,
): boolean {
  if (task.markedToday) return true
  if (!task.dueDate) return false
  return task.dueDate <= dayKeyPlus(day, horizonDays)
}

export interface AssembledPlan {
  day: string
  reviews: { count: number; minutes: number; estimated: boolean }
  tasks: PlanTaskInput[]
  events: FixedEventInput[]
  capacityMinutes: number
  /** Rule 5: the work minutes the plan claims, reviews plus tasks. */
  plannedMinutes: number
}

/** Rules 1, 2 and 5: the four inputs, counted once each. */
export function assemblePlan(input: PlanInputs): AssembledPlan {
  const count = Math.max(0, Math.round(input.reviews.count))
  const measured = input.reviews.measuredMinutes
  const estimated = count > 0 && (measured === undefined || !Number.isFinite(measured))
  const reviewMinutes = count === 0 ? 0 : Math.round(measured ?? count * REVIEW_ESTIMATE_MINUTES)
  const tasks = input.tasks.filter((task) => taskEntersPlan(task, input.day))
  const plannedMinutes =
    reviewMinutes + tasks.reduce((sum, task) => sum + Math.max(0, task.estimateMinutes), 0)
  return {
    day: input.day,
    reviews: { count, minutes: reviewMinutes, estimated },
    tasks,
    events: [...input.events],
    capacityMinutes: clampCapacity(input.capacityMinutes),
    plannedMinutes,
  }
}

export interface CapacityVerdict {
  /** Rule 4: more than twenty percent over capacity warns; it never truncates. */
  over: boolean
  overBy: number
}

export function capacityVerdict(plannedMinutes: number, capacityMinutes: number): CapacityVerdict {
  const capacity = clampCapacity(capacityMinutes)
  const overBy = plannedMinutes - capacity
  return { over: overBy > capacity * (OVER_CAPACITY_RATIO - 1), overBy: Math.max(0, overBy) }
}

/** Rule 5: the plan shows its arithmetic. */
export function inputsSummary(plan: AssembledPlan): string {
  const reviewPart = plan.reviews.estimated
    ? `due ${plan.reviews.count} (estimated)`
    : `due ${plan.reviews.count}`
  return `${reviewPart}, tasks ${plan.tasks.length}, capacity ${plan.capacityMinutes} min, planned ${plan.plannedMinutes} min`
}

export interface Suggestion {
  id: 'add-task' | 'start-review' | 'set-capacity'
  label: string
}

/** Rule 7: a day with no inputs gets three suggested actions, not a schedule. */
export function emptyDaySuggestions(): Suggestion[] {
  return [
    { id: 'add-task', label: 'Add a task with a date' },
    { id: 'start-review', label: 'Start a review session' },
    { id: 'set-capacity', label: 'Set how long today has' },
  ]
}

/** Rule 6: a plan the user already started is not reshuffled without asking. */
export function regenerationNeedsConfirmation(startedItems: number): boolean {
  return startedItems > 0
}
