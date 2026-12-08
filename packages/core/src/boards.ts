/**
 * Boards (S3-24) — board views + the drag-applies-rule engine over the SP
 * task model (`./tasks`).
 *
 * Mental model: a board VIEW is an ordered list of COLUMNS, and every column
 * owns a RULE CHIP — a filter (which tasks belong in the column) plus an
 * apply-patch (what dropping a task there SETS). Dragging is therefore not
 * cosmetic: the drop applies the chip's patch through {@link applyChip}, so
 * "move to column" and "edit fields" can never drift apart. This is SP's
 * custom-boards idea, grounded in pure functions so every host (web page,
 * tests, a future worker) shares one engine.
 *
 * Built-ins:
 * - **Kanban** — columns by priority (`Backlog/Low/Medium/High` + `Done`);
 *   dragging re-prioritizes or completes.
 * - **Eisenhower** — the urgent×important quadrants. Urgency is DATA, not
 *   opinion: a task is urgent when it is overdue, or due/deadline within
 *   `URGENT_WINDOW_DAYS` (default 7); importance is `high|medium` priority.
 *   Dropping into a quadrant aligns the two axes (see the built-in chips).
 *
 * Custom rule views are S3-44's extension space; the persistence row lives
 * in `task_views` (S3-17 handlers), while the in-memory view shapes here are
 * the single source of truth the page renders.
 *
 * Pure module: no I/O, no clock reads — `today` (YYYY-MM-DD) is a parameter.
 */
import { dayKeySchema, taskItemSchema, type TaskItem, type TaskPriority } from './tasks'

// ── Rule chips ──────────────────────────────────────────────────────────────

/**
 * The chip schemas below are narrowed by hand (#2089). They used to be zod
 * objects composed from core's own schemas, which meant zod reached every board
 * route through this file; the checks are the ones those schemas made and no
 * more, so a payload that was refused before is still refused and one that was
 * accepted is still accepted. zod still reaches the routes through
 * `taskItemSchema`, which validates a patched task at the bottom of
 * {@link applyChip} - that import is the `tasks` slice, not this one.
 */
const TASK_PRIORITIES: readonly string[] = ['none', 'low', 'medium', 'high']
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isBoundedString(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length >= 1 && value.length <= max
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function isPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && TASK_PRIORITIES.includes(value)
}

/**
 * The filter half of a rule chip — every present key must hold for a task
 * to match. Absent keys don't constrain (a chip with only `isDone: true`
 * matches every completed task). `urgent`/`important` are the DATA-DRIVEN
 * Eisenhower axes (see {@link isUrgent}/{@link isImportant}) — they make
 * each quadrant's chip distinguishable, so `buildBoard`'s first-match rule
 * lands every open task in exactly one quadrant.
 */
export interface BoardChipFilter {
  isDone?: boolean
  /** Won't-do tasks are excluded from every chip unless explicitly matched. */
  wonthado?: boolean
  /** Task priority is one of these (absent = any). */
  priority?: TaskPriority[]
  /** Task belongs to this project id (absent = any project). */
  projectId?: number
  /** Task carries this tag id. */
  tagId?: number
  /** Task has any due value. */
  hasDue?: boolean
  /** Due (or deadline) is overdue relative to `today`. */
  overdue?: boolean
  /** Due (or deadline) falls within N days of `today` (inclusive). */
  dueWithinDays?: number
  /** Urgent axis (overdue, or due/deadline within the window). */
  urgent?: boolean
  /** Important axis (priority high|medium). */
  important?: boolean
}

function narrowChipFilter(input: unknown): BoardChipFilter | null {
  if (input === undefined) return {}
  if (!isRecord(input)) return null
  const out: BoardChipFilter = {}
  for (const key of ['isDone', 'wonthado', 'hasDue', 'overdue', 'urgent', 'important'] as const) {
    const value = input[key]
    if (value === undefined) continue
    if (typeof value !== 'boolean') return null
    out[key] = value
  }
  if (input.priority !== undefined) {
    if (!Array.isArray(input.priority) || !input.priority.every(isPriority)) return null
    out.priority = [...input.priority]
  }
  for (const key of ['projectId', 'tagId'] as const) {
    const value = input[key]
    if (value === undefined) continue
    if (!isPositiveInt(value)) return null
    out[key] = value
  }
  if (input.dueWithinDays !== undefined) {
    if (!isIntInRange(input.dueWithinDays, 0, 3650)) return null
    out.dueWithinDays = input.dueWithinDays
  }
  return out
}

/**
 * The apply half of a rule chip — the patch a drop sets. At most one due
 * policy per chip: `clearDue`, or `dueInDays` (relative to `today`), or a
 * literal `due` (a full SP due value). {@link narrowChipApply} keeps impossible
 * combinations out of the model rather than out of the UI.
 */
export interface BoardChipApply {
  isDone?: boolean
  priority?: TaskPriority
  projectId?: number | null
  addTagId?: number
  removeTagId?: number
  clearDue?: true
  /** Due = `today + dueInDays` days (a `YYYY-MM-DD` day-key). */
  dueInDays?: number
  /** Literal due value (day-key, or ISO timestamp with `dueWithTime`). */
  due?: string
  /** Literal deadline day-key (S3-63 semantics). */
  deadline?: string | null
}

function narrowChipApply(input: unknown): BoardChipApply | null {
  if (input === undefined) return {}
  if (!isRecord(input)) return null
  const out: BoardChipApply = {}
  if (input.isDone !== undefined) {
    if (typeof input.isDone !== 'boolean') return null
    out.isDone = input.isDone
  }
  if (input.priority !== undefined) {
    if (!isPriority(input.priority)) return null
    out.priority = input.priority
  }
  if (input.projectId !== undefined) {
    if (input.projectId !== null && !isPositiveInt(input.projectId)) return null
    out.projectId = input.projectId as number | null
  }
  for (const key of ['addTagId', 'removeTagId'] as const) {
    const value = input[key]
    if (value === undefined) continue
    if (!isPositiveInt(value)) return null
    out[key] = value
  }
  if (input.clearDue !== undefined) {
    if (input.clearDue !== true) return null
    out.clearDue = true
  }
  if (input.dueInDays !== undefined) {
    if (!isIntInRange(input.dueInDays, 0, 3650)) return null
    out.dueInDays = input.dueInDays
  }
  if (input.due !== undefined) {
    if (!isBoundedString(input.due, 40)) return null
    out.due = input.due
  }
  if (input.deadline !== undefined) {
    if (
      input.deadline !== null &&
      !(typeof input.deadline === 'string' && DAY_KEY.test(input.deadline))
    )
      return null
    out.deadline = input.deadline as string | null
  }
  // The zod `.refine`: a chip cannot both clear the due and set one.
  if (out.clearDue === true && (out.dueInDays !== undefined || out.due !== undefined)) return null
  return out
}

/** A rule chip: the reason a column exists (filter) + what a drop does (apply). */
export interface BoardRuleChip {
  /** Stable chip id (built-ins use `builtin:*`, custom ones any slug). */
  id: string
  /** Human label shown on the column header AND the chip. */
  label: string
  filter: BoardChipFilter
  apply: BoardChipApply
}

function narrowRuleChip(input: unknown): BoardRuleChip | null {
  if (!isRecord(input)) return null
  if (!isBoundedString(input.id, 80) || !isBoundedString(input.label, 120)) return null
  const filter = narrowChipFilter(input.filter)
  const apply = narrowChipApply(input.apply)
  if (filter === null || apply === null) return null
  return { id: input.id, label: input.label, filter, apply }
}

/** One board column: a chip plus its display identity. */
export interface BoardColumn {
  id: string
  label: string
  chip: BoardRuleChip
}

function narrowBoardColumn(input: unknown): BoardColumn | null {
  if (!isRecord(input)) return null
  if (!isBoundedString(input.id, 80) || !isBoundedString(input.label, 120)) return null
  const chip = narrowRuleChip(input.chip)
  if (chip === null) return null
  return { id: input.id, label: input.label, chip }
}

/** A board view: kind + ordered columns. Built-ins are factory functions. */
export interface BoardView {
  id: string
  name: string
  kind: 'kanban' | 'eisenhower' | 'custom'
  columns: BoardColumn[]
}

/**
 * The boundary for a stored or posted board view (#2089): one to twenty
 * columns, each with a chip that narrows, and a kind from the closed set. A
 * row that fails any check is dropped rather than repaired, which is what the
 * zod schema did and what `parseBoardViews` relies on to degrade to no custom
 * views instead of half a board.
 */
export function narrowBoardView(input: unknown): BoardView | null {
  if (!isRecord(input)) return null
  if (!isBoundedString(input.id, 80) || !isBoundedString(input.name, 200)) return null
  if (input.kind !== 'kanban' && input.kind !== 'eisenhower' && input.kind !== 'custom') return null
  if (!Array.isArray(input.columns) || input.columns.length < 1 || input.columns.length > 20)
    return null
  const columns: BoardColumn[] = []
  for (const raw of input.columns) {
    const column = narrowBoardColumn(raw)
    if (column === null) return null
    columns.push(column)
  }
  return { id: input.id, name: input.name, kind: input.kind, columns }
}

/** Urgency window for the Eisenhower built-in (days from `today`). */
export const URGENT_WINDOW_DAYS = 7

/**
 * `today + days` as a `YYYY-MM-DD` day-key (UTC arithmetic on the key —
 * no clock reads; `today` is already a normalized day-key).
 */
export function addDays(today: string, days: number): string {
  const parsed = dayKeySchema.parse(today)
  const [y, m, d] = parsed.split('-').map(Number)
  const next = new Date(Date.UTC(y, m - 1, d + days))
  const mm = String(next.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(next.getUTCDate()).padStart(2, '0')
  return `${next.getUTCFullYear()}-${mm}-${dd}`
}

/** Day-key of a task's `due` (the calendar half of possibly-timestamped dues). */
function dueDayKey(task: TaskItem): string | null {
  if (!task.due) return null
  return task.due.slice(0, 10)
}

/** True when the due (or deadline) is strictly before `today` (overdue). */
function isOverdue(task: TaskItem, today: string): boolean {
  const due = dueDayKey(task)
  const deadline = task.deadline
  const first = [due, deadline].filter((v): v is string => v !== null).sort()[0]
  return first !== undefined && first < today
}

/**
 * True when the task is URGENT (Eisenhower axis): overdue, or due/deadline
 * within `URGENT_WINDOW_DAYS` of `today` (inclusive). Data-driven — never
 * a manual flag.
 */
export function isUrgent(task: TaskItem, today: string): boolean {
  const due = dueDayKey(task)
  const deadline = task.deadline
  const limit = addDays(today, URGENT_WINDOW_DAYS)
  for (const value of [due, deadline]) {
    if (value !== null && value >= today && value <= limit) return true
  }
  return isOverdue(task, today)
}

/** True when the task is IMPORTANT (Eisenhower axis): high|medium priority. */
function isImportant(task: TaskItem): boolean {
  return task.priority === 'high' || task.priority === 'medium'
}

/** The Eisenhower quadrant of a task (open tasks only — done tasks: null). */
type EisenhowerQuadrant = 'q1' | 'q2' | 'q3' | 'q4'

/**
 * Quadrant of an open task: Q1 urgent+important (do now), Q2 important
 * (schedule), Q3 urgent (delegate/quick), Q4 neither (drop-or-someday).
 * Done and won't-do tasks have no quadrant.
 */
export function eisenhowerQuadrant(task: TaskItem, today: string): EisenhowerQuadrant | null {
  if (task.isDone || task.wonthado) return null
  const urgent = isUrgent(task, today)
  const important = isImportant(task)
  if (urgent && important) return 'q1'
  if (!urgent && important) return 'q2'
  if (urgent && !important) return 'q3'
  return 'q4'
}

// ── Built-in views ──────────────────────────────────────────────────────────

/**
 * The built-in Kanban view: priority columns + Done. Dragging between the
 * priority columns re-prioritizes (clearing nothing else); dropping on
 * Done completes. `id: 0` keeps it hashable without a DB row.
 */
export function kanbanBoardView(): BoardView {
  const priorityChip = (priority: TaskPriority, label: string): BoardColumn => ({
    id: `kanban-${priority}`,
    label,
    chip: {
      id: `builtin:kanban:${priority}`,
      label,
      filter: { isDone: false, wonthado: false, priority: [priority] },
      apply: { priority, isDone: false },
    },
  })
  return {
    id: 'builtin-kanban',
    name: 'Kanban',
    kind: 'kanban',
    columns: [
      priorityChip('none', 'Backlog'),
      priorityChip('low', 'Low'),
      priorityChip('medium', 'Medium'),
      priorityChip('high', 'High'),
      {
        id: 'kanban-done',
        label: 'Done',
        chip: {
          id: 'builtin:kanban:done',
          label: 'Done',
          filter: { isDone: true },
          apply: { isDone: true },
        },
      },
    ],
  }
}

/**
 * The built-in Eisenhower view: the four quadrants. Drops align BOTH axes
 * (priority + due policy): Q1 do-now gets `high` + due in a week, Q2
 * schedule gets `high` + no due, Q3 urgent-but-small gets `low` + due, Q4
 * gets `low` + no due. An existing more-precise due (a timestamp, or any
 * due the user set) is left alone unless the quadrant's policy clears it —
 * the apply only touches priority + clears/sets due per the table above.
 */
export function eisenhowerBoardView(): BoardView {
  const quadrant = (
    id: EisenhowerQuadrant,
    label: string,
    important: boolean,
    urgent: boolean,
  ): BoardColumn => ({
    id: `eisenhower-${id}`,
    label,
    chip: {
      id: `builtin:eisenhower:${id}`,
      label,
      // Quadrants must be MUTUALLY EXCLUSIVE filters — buildBoard assigns by
      // first match, so an under-specified filter would swallow every open
      // task into Q1.
      filter: {
        isDone: false,
        wonthado: false,
        important,
        urgent,
      },
      apply: {
        priority: important ? 'high' : 'low',
        ...(urgent ? { dueInDays: URGENT_WINDOW_DAYS } : { clearDue: true }),
      },
    },
  })
  return {
    id: 'builtin-eisenhower',
    name: 'Eisenhower',
    kind: 'eisenhower',
    columns: [
      quadrant('q1', 'Do now (urgent + important)', true, true),
      quadrant('q2', 'Schedule (important)', true, false),
      quadrant('q3', 'Quick wins (urgent)', false, true),
      quadrant('q4', 'Someday / drop', false, false),
    ],
  }
}

// ── Matching + application ──────────────────────────────────────────────────

/** Pure filter evaluation of one chip against one task. */
export function matchesChip(task: TaskItem, chip: BoardRuleChip, today: string): boolean {
  const f = chip.filter
  if (f.isDone !== undefined && task.isDone !== f.isDone) return false
  if (f.wonthado !== undefined && task.wonthado !== f.wonthado) return false
  if (f.priority !== undefined && !f.priority.includes(task.priority)) return false
  if (f.projectId !== undefined && task.projectId !== f.projectId) return false
  if (f.tagId !== undefined && !task.tagIds.includes(f.tagId)) return false
  if (f.hasDue !== undefined && (task.due !== null) !== f.hasDue) return false
  if (f.overdue !== undefined && isOverdue(task, today) !== f.overdue) return false
  if (f.dueWithinDays !== undefined && !isUrgent(task, today)) return false
  if (f.urgent !== undefined && isUrgent(task, today) !== f.urgent) return false
  if (f.important !== undefined && isImportant(task) !== f.important) return false
  return true
}

/** A caption is a catalog key plus the values its sentence interpolates. */
interface ChipCaption {
  key: string
  values: Record<string, string>
}

/**
 * A column's rule as a catalog key, for the caption under the column header.
 *
 * The chip's `label` is a short name ("High"); the filter is the actual rule. This
 * returns the KEY of a whole sentence per chip shape, never a sentence assembled
 * from fragments: a sentence split into subject and tail lands in a different
 * order in Arabic and its agreement changes with it, so each shape gets a
 * sentence someone wrote on purpose, in both languages, with placeholders only
 * for the values that vary.
 */
export function describeChip(chip: BoardRuleChip): ChipCaption {
  const f = chip.filter
  const open = f.isDone === false || f.isDone === undefined
  if (f.isDone === true) return { key: 'boards.caption.done', values: {} }
  if (f.wonthado === true) return { key: 'boards.caption.wontDo', values: {} }
  if (f.priority !== undefined && f.priority.length === 1) {
    const only = f.priority[0]
    if (only === 'none') return { key: 'boards.caption.noPriority', values: {} }
    if (only === 'low') return { key: 'boards.caption.lowPriority', values: {} }
    if (only === 'medium') return { key: 'boards.caption.mediumPriority', values: {} }
    if (only === 'high') return { key: 'boards.caption.highPriority', values: {} }
  }
  if (f.overdue === true) return { key: 'boards.caption.overdue', values: {} }
  if (f.dueWithinDays !== undefined) {
    return { key: 'boards.caption.dueWithin', values: { days: String(f.dueWithinDays) } }
  }
  if (f.urgent !== undefined && f.important !== undefined) {
    if (f.urgent && f.important) return { key: 'boards.caption.urgentImportant', values: {} }
    if (f.important) return { key: 'boards.caption.importantOnly', values: {} }
    if (f.urgent) return { key: 'boards.caption.urgentOnly', values: {} }
    return { key: 'boards.caption.neither', values: {} }
  }
  if (f.projectId !== undefined) return { key: 'boards.caption.project', values: {} }
  if (f.tagId !== undefined) return { key: 'boards.caption.tag', values: {} }
  if (open && f.hasDue === true) return { key: 'boards.caption.hasDue', values: {} }
  if (open && f.hasDue === false) return { key: 'boards.caption.noDue', values: {} }
  return { key: 'boards.caption.custom', values: {} }
}

/** One board column's matched tasks + the chip that produced it. */
interface BuiltBoardColumn {
  column: BoardColumn
  tasks: TaskItem[]
}

/**
 * Build a board: first matching column wins (a task appears exactly once,
 * in column order). Done/won't-do tasks only land where a chip explicitly
 * matches their state; open tasks never match a done-only column. Tasks no
 * column claims are returned separately (`unmatched`) so the page can be
 * honest about them instead of silently hiding work.
 */
export function buildBoard(
  view: BoardView,
  tasks: TaskItem[],
  today: string,
): { columns: BuiltBoardColumn[]; unmatched: TaskItem[] } {
  const columns: BuiltBoardColumn[] = view.columns.map((column) => ({
    column,
    tasks: [],
  }))
  const unmatched: TaskItem[] = []
  for (const task of tasks) {
    const target = columns.find(({ column }) => matchesChip(task, column.chip, today))
    if (target) target.tasks.push(task)
    else unmatched.push(task)
  }
  return { columns, unmatched }
}

/**
 * Apply a chip's patch to a task (the drag-drop contract). Immutable:
 * returns a NEW TaskItem with `updatedAt` re-stamped and the model
 * re-validated through `taskItemSchema` — an illegal patch throws zod's
 * error at the boundary instead of producing a half-valid row. Done and
 * won't-do tasks are not re-opened by accident: an `isDone: false` apply on
 * a won't-do task keeps `wonthado` intact (won't-do is a user decision,
 * S3-66).
 */
export function applyChip(task: TaskItem, chip: BoardRuleChip, today: string): TaskItem {
  // The chip (filter + apply) is narrowed before any field is read, so an
  // illegal patch (e.g. clearDue + a due) throws instead of silently applying
  // a policy mix.
  const narrowed = narrowRuleChip(chip)
  if (narrowed === null) throw new Error('illegal board chip')
  const apply = narrowed.apply
  const next: TaskItem = {
    ...task,
    priority: apply.priority ?? task.priority,
    isDone: apply.isDone ?? task.isDone,
    projectId: apply.projectId !== undefined ? apply.projectId : task.projectId,
    due:
      apply.clearDue === true
        ? null
        : apply.due !== undefined
          ? apply.due
          : apply.dueInDays !== undefined
            ? addDays(today, apply.dueInDays)
            : task.due,
    deadline: apply.deadline !== undefined ? apply.deadline : task.deadline,
    tagIds: (() => {
      let ids = task.tagIds
      if (apply.addTagId !== undefined && !ids.includes(apply.addTagId)) {
        ids = [...ids, apply.addTagId]
      }
      if (apply.removeTagId !== undefined) {
        ids = ids.filter((id) => id !== apply.removeTagId)
      }
      return ids
    })(),
    // Timestamps: this is a FIELD patch, not a persistence write — keep the
    // task's existing stamps; the PATCH handler (S3-16) re-stamps
    // updatedAt/doneAt server-side when the drag's patch lands.
    updatedAt: task.updatedAt,
    doneAt:
      apply.isDone === true
        ? (task.doneAt ?? task.updatedAt)
        : apply.isDone === false
          ? null
          : task.doneAt,
  }
  return taskItemSchema.parse(next)
}
