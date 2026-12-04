'use client'

/**
 * Custom board views — device-local store for S3-24's saved rule views.
 *
 * Why device-local (audit L7a family, like `@/lib/calendar-feeds`): the
 * `task_views` rows (S3-17) persist a single filter per view — enough for
 * filtered LISTS, not for a multi-column board whose columns each carry a
 * filter+apply chip. The full shape lives here until the schema gains a
 * columns column (a LEAD batch — see docs/SHARED_CHANGES.md, not requested
 * yet); every read narrows the stored record by hand (`narrowStoredView`) so
 * a corrupted record degrades to "no custom views", never a crash.
 *
 * No schema library on purpose (BUNDLE-5, board #2065): this module is
 * reached by /boards before anything is clicked, so a schema imported here
 * would ride that route's first load for a shape this file already knows.
 * The engine types still come from `@learning-hub/core/boards` — as types,
 * which the compiler erases.
 */
import type {
  BoardChipApply,
  BoardChipFilter,
  BoardColumn,
  BoardRuleChip,
  BoardView,
} from '@learning-hub/core/boards'
import type { TaskPriority } from '@learning-hub/core/tasks'

const KEY = 'lh-board-views'
const LIMIT = 20
const MAX_COLUMNS = 20
const MAX_DAYS = 3650
const PRIORITIES: readonly TaskPriority[] = ['none', 'low', 'medium', 'high']
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** A saved custom view: the engine's shape with `kind` pinned to 'custom'. */
export type StoredBoardView = Omit<BoardView, 'kind'> & { kind: 'custom' }

// ── Narrowing (what a stored record has to be, checked by hand) ─────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A string of `min`..`max` characters, or null. */
function text(value: unknown, max: number, min = 1): string | null {
  if (typeof value !== 'string') return null
  return value.length >= min && value.length <= max ? value : null
}

/** A whole number in `0..max`, or null. */
function count(value: unknown, max: number): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null
  return value >= 0 && value <= max ? value : null
}

/** A row id (a positive integer), or null. */
function rowId(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null
  return value > 0 ? value : null
}

function priorityOf(value: unknown): TaskPriority | null {
  return PRIORITIES.find((candidate) => candidate === value) ?? null
}

/**
 * The filter half of a chip. Absent keys stay absent (they don't constrain);
 * a present key with the wrong type makes the whole chip unusable, which is
 * what the schema did — the view is dropped rather than rendered with a
 * filter nobody wrote.
 */
function narrowFilter(value: unknown): BoardChipFilter | null {
  if (!isRecord(value)) return null
  const filter: BoardChipFilter = {}
  for (const key of ['isDone', 'wonthado', 'hasDue', 'overdue', 'urgent', 'important'] as const) {
    const raw = value[key]
    if (raw === undefined) continue
    if (typeof raw !== 'boolean') return null
    filter[key] = raw
  }
  if (value.priority !== undefined) {
    if (!Array.isArray(value.priority)) return null
    const list: TaskPriority[] = []
    for (const raw of value.priority) {
      const priority = priorityOf(raw)
      if (priority === null) return null
      list.push(priority)
    }
    filter.priority = list
  }
  for (const key of ['projectId', 'tagId'] as const) {
    const raw = value[key]
    if (raw === undefined) continue
    const id = rowId(raw)
    if (id === null) return null
    filter[key] = id
  }
  if (value.dueWithinDays !== undefined) {
    const days = count(value.dueWithinDays, MAX_DAYS)
    if (days === null) return null
    filter.dueWithinDays = days
  }
  return filter
}

/** The apply half of a chip, with the schema's one rule: `clearDue` excludes a due. */
function narrowApply(value: unknown): BoardChipApply | null {
  if (!isRecord(value)) return null
  const apply: BoardChipApply = {}
  if (value.isDone !== undefined) {
    if (typeof value.isDone !== 'boolean') return null
    apply.isDone = value.isDone
  }
  if (value.priority !== undefined) {
    const priority = priorityOf(value.priority)
    if (priority === null) return null
    apply.priority = priority
  }
  if (value.projectId !== undefined) {
    if (value.projectId === null) apply.projectId = null
    else {
      const id = rowId(value.projectId)
      if (id === null) return null
      apply.projectId = id
    }
  }
  for (const key of ['addTagId', 'removeTagId'] as const) {
    const raw = value[key]
    if (raw === undefined) continue
    const id = rowId(raw)
    if (id === null) return null
    apply[key] = id
  }
  if (value.clearDue !== undefined) {
    if (value.clearDue !== true) return null
    apply.clearDue = true
  }
  if (value.dueInDays !== undefined) {
    const days = count(value.dueInDays, MAX_DAYS)
    if (days === null) return null
    apply.dueInDays = days
  }
  if (value.due !== undefined) {
    const due = text(value.due, 40)
    if (due === null) return null
    apply.due = due
  }
  if (value.deadline !== undefined) {
    if (value.deadline === null) apply.deadline = null
    else {
      const deadline = typeof value.deadline === 'string' ? value.deadline : null
      if (deadline === null || !DAY_KEY.test(deadline)) return null
      apply.deadline = deadline
    }
  }
  if (apply.clearDue === true && (apply.dueInDays !== undefined || apply.due !== undefined)) {
    return null
  }
  return apply
}

function narrowChip(value: unknown): BoardRuleChip | null {
  if (!isRecord(value)) return null
  const id = text(value.id, 80)
  const label = text(value.label, 120)
  if (id === null || label === null) return null
  // An absent half is the empty half (a chip that matches everything, or sets
  // nothing), exactly as the schema's `.default({})` read it.
  const filter = value.filter === undefined ? {} : narrowFilter(value.filter)
  const apply = value.apply === undefined ? {} : narrowApply(value.apply)
  if (filter === null || apply === null) return null
  return { id, label, filter, apply }
}

function narrowColumn(value: unknown): BoardColumn | null {
  if (!isRecord(value)) return null
  const id = text(value.id, 80)
  const label = text(value.label, 120)
  if (id === null || label === null) return null
  const chip = narrowChip(value.chip)
  if (chip === null) return null
  return { id, label, chip }
}

/**
 * A stored record as a custom view, or null when it is not one. Exported so a
 * test can drive the narrowing directly; the store functions below are the
 * only production callers.
 */
export function narrowStoredView(value: unknown): StoredBoardView | null {
  if (!isRecord(value)) return null
  const id = text(value.id, 80)
  const name = text(value.name, 200)
  if (id === null || name === null) return null
  if (value.kind !== undefined && value.kind !== 'custom') return null
  if (!Array.isArray(value.columns)) return null
  if (value.columns.length < 1 || value.columns.length > MAX_COLUMNS) return null
  const columns: BoardColumn[] = []
  for (const raw of value.columns) {
    const column = narrowColumn(raw)
    if (column === null) return null
    columns.push(column)
  }
  return { id, name, kind: 'custom', columns }
}

// ── Store ───────────────────────────────────────────────────────────────────

/** Read the saved custom views (empty list off-storage / corrupted). */
export function loadBoardViews(): StoredBoardView[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const views: StoredBoardView[] = []
    for (const item of parsed) {
      const view = narrowStoredView(item)
      if (view !== null) views.push(view)
    }
    return views
  } catch {
    return []
  }
}

/** Persist the custom views (capped; invalid rows dropped; silent on storage errors). */
export function saveBoardViews(views: StoredBoardView[]): StoredBoardView[] {
  const valid: StoredBoardView[] = []
  for (const view of views.slice(0, LIMIT)) {
    const narrowed = narrowStoredView(view)
    if (narrowed !== null) valid.push(narrowed)
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(valid))
    } catch {
      // private mode / quota — views stay session-local
    }
  }
  return valid
}

/**
 * Save (upsert by id) a custom view; returns the updated list. A view that is
 * not a usable board (no columns, a chip with a broken half) is not stored —
 * the list comes back unchanged instead of throwing out of a click handler.
 */
export function putBoardView(view: Omit<BoardView, 'kind'>): StoredBoardView[] {
  const stored = narrowStoredView({ ...view, kind: 'custom' })
  if (stored === null) return loadBoardViews()
  const others = loadBoardViews().filter((candidate) => candidate.id !== stored.id)
  return saveBoardViews([...others, stored])
}

/** Delete by id (idempotent). */
export function removeBoardView(id: string): StoredBoardView[] {
  return saveBoardViews(loadBoardViews().filter((view) => view.id !== id))
}
