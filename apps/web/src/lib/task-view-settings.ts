/**
 * Task-view settings (S3-44) — the show/hide/sort/group state per view,
 * device-local (the audit L7a family: `task_views` rows persist the
 * server-shareable half — name/kind/filter/sort/group — while these row
 * presentation toggles stay on the device, like `@/lib/board-views`).
 *
 * Every read narrows the stored record by hand: a corrupted record degrades
 * to the calm defaults, never a crash. Keys are per view (`default` for the
 * un-saved list).
 *
 * No schema library on purpose (BUNDLE-5, board #2065): /tasks reaches this
 * module before anything is clicked, so a schema imported here would ride
 * that route's first load for a shape of five booleans and two enums.
 */

/** The list's sort key (`manual` = the stored order ordinal). */
export type TaskSortKey = 'manual' | 'due' | 'deadline' | 'priority' | 'estimate' | 'title'

/** The list's grouping (`none` = one flat list). */
export type TaskGroupKey = 'none' | 'project' | 'tag' | 'priority' | 'due'

/** Which columns a task list shows and how it sorts/groups (S3-44). */
export interface TaskViewSettings {
  showEstimate: boolean
  showPriority: boolean
  showDeadline: boolean
  showTags: boolean
  showProject: boolean
  sortBy: TaskSortKey
  groupBy: TaskGroupKey
}

const SORT_KEYS: readonly TaskSortKey[] = [
  'manual',
  'due',
  'deadline',
  'priority',
  'estimate',
  'title',
]
const GROUP_KEYS: readonly TaskGroupKey[] = ['none', 'project', 'tag', 'priority', 'due']

/** Calm defaults (everything on, manual order, flat list). */
const DEFAULTS: TaskViewSettings = {
  showEstimate: true,
  showPriority: true,
  showDeadline: true,
  showTags: true,
  showProject: false,
  sortBy: 'manual',
  groupBy: 'none',
}

const BOOLEAN_KEYS = [
  'showEstimate',
  'showPriority',
  'showDeadline',
  'showTags',
  'showProject',
] as const

/** Calm defaults (everything on, manual order, flat list) — a fresh copy. */
export function defaultTaskViewSettings(): TaskViewSettings {
  return { ...DEFAULTS }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sortKeyOf(value: unknown): TaskSortKey | null {
  return SORT_KEYS.find((candidate) => candidate === value) ?? null
}

function groupKeyOf(value: unknown): TaskGroupKey | null {
  return GROUP_KEYS.find((candidate) => candidate === value) ?? null
}

/**
 * Stored settings as settings, with a default standing in for every field the
 * record does not carry usably. A record that is not an object reads as the
 * defaults; a record with one broken field keeps the fields that are sound —
 * a corrupted toggle cannot take the user's other choices with it.
 *
 * Exported so a test can drive the narrowing directly; the store functions
 * below are the only production callers.
 */
export function narrowTaskViewSettings(value: unknown): TaskViewSettings {
  if (!isRecord(value)) return defaultTaskViewSettings()
  const settings = defaultTaskViewSettings()
  for (const key of BOOLEAN_KEYS) {
    const raw = value[key]
    if (typeof raw === 'boolean') settings[key] = raw
  }
  const sortBy = sortKeyOf(value.sortBy)
  if (sortBy !== null) settings.sortBy = sortBy
  const groupBy = groupKeyOf(value.groupBy)
  if (groupBy !== null) settings.groupBy = groupBy
  return settings
}

const KEY_PREFIX = 'lh:task-view-settings:'

/** Load one view's settings (defaults off-storage / corrupted). */
export function loadTaskViewSettings(viewKey: string): TaskViewSettings {
  if (typeof window === 'undefined') return defaultTaskViewSettings()
  try {
    const raw = window.localStorage.getItem(KEY_PREFIX + viewKey)
    if (!raw) return defaultTaskViewSettings()
    return narrowTaskViewSettings(JSON.parse(raw) as unknown)
  } catch {
    return defaultTaskViewSettings()
  }
}

/** Persist one view's settings (narrowed first; silent on storage errors). */
export function saveTaskViewSettings(viewKey: string, settings: TaskViewSettings): void {
  if (typeof window === 'undefined') return
  const valid = narrowTaskViewSettings(settings)
  try {
    window.localStorage.setItem(KEY_PREFIX + viewKey, JSON.stringify(valid))
  } catch {
    // private mode / quota — settings stay session-local
  }
}
