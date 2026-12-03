/**
 * Checklist values for database cells (DBS-015.2).
 *
 * A checklist cell holds a list of `{ id, text, done }` items. The rules here are pure: a list goes
 * in, a checked list or a progress figure comes out, and nothing is mutated. Progress is `done` over
 * `total`, and it is the figure a rollup reads. Reordering is by index, so a drag handle can call it
 * with the row it moved from and the row it landed on.
 *
 * The property type is not added to `PROPERTY_TYPES` by this module, so no database column uses a
 * checklist yet. The grid, the cell editor and the progress bar are not built.
 */
import { DATABASE_LIMITS, DatabaseError } from './types'

export interface ChecklistItem {
  readonly id: string
  readonly text: string
  readonly done: boolean
}

export type ChecklistValue = readonly ChecklistItem[]

/** Most items one checklist cell may hold. A choice of this module, not a number from the spec. */
export const CHECKLIST_MAX_ITEMS = 500
/** Longest item id. Ids are chosen by the caller and must be unique within the list. */
export const CHECKLIST_MAX_ID_CHARS = 64

export interface ChecklistProgress {
  readonly done: number
  readonly total: number
  /** Whole percent, rounded to the nearest. Zero when the list is empty. */
  readonly percent: number
}

export type ChecklistLocale = 'en' | 'ar'

const ITEM_KEYS = ['id', 'text', 'done'] as const

function invalid(message: string): never {
  throw new DatabaseError('invalid_value', message)
}

function checkItem(raw: unknown): ChecklistItem {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    invalid('Each checklist item must be an object')
  const item = raw as Record<string, unknown>
  for (const key of Object.keys(item)) {
    if (!(ITEM_KEYS as readonly string[]).includes(key))
      invalid('A checklist item has a field that is not allowed')
  }
  const { id, text, done } = item
  if (typeof id !== 'string' || id.length === 0 || id.length > CHECKLIST_MAX_ID_CHARS)
    invalid('A checklist item needs an id of 1 to 64 characters')
  if (
    typeof text !== 'string' ||
    new TextEncoder().encode(text).byteLength > DATABASE_LIMITS.textBytes
  )
    invalid('Checklist item text must fit within 100 KB')
  if (typeof done !== 'boolean') invalid('Checklist item done must be true or false')
  return { id, text, done }
}

/**
 * Checks a stored or typed checklist value. Returns a fresh list of items. Refuses anything that is
 * not an array of `{ id, text, done }`, duplicate ids, and more than the item limit.
 */
export function checkChecklistValue(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) invalid('A checklist value must be a list of items')
  if (value.length > CHECKLIST_MAX_ITEMS) invalid('A checklist can hold 500 items at most')
  const items = value.map(checkItem)
  if (new Set(items.map((item) => item.id)).size !== items.length)
    invalid('Checklist item ids must be unique')
  return items
}

/** Done over total, and the whole percent. An empty list is 0 of 0, at 0 percent. */
export function checklistProgress(items: ChecklistValue): ChecklistProgress {
  const total = items.length
  const done = items.filter((item) => item.done).length
  const percent = total === 0 ? 0 : Math.round((done * 100) / total)
  return { done, total, percent }
}

/** Adds an item at the end, not done. The caller supplies the id. */
export function addChecklistItem(
  items: ChecklistValue,
  item: { id: string; text: string },
): ChecklistItem[] {
  return checkChecklistValue([...items, { id: item.id, text: item.text, done: false }])
}

/** Returns a new list with one item set to done or not done. Refuses an unknown id. */
export function setChecklistItemDone(
  items: ChecklistValue,
  id: string,
  done: boolean,
): ChecklistItem[] {
  if (!items.some((item) => item.id === id)) invalid('No checklist item has that id')
  return checkChecklistValue(items.map((item) => (item.id === id ? { ...item, done } : item)))
}

/**
 * Moves the item at `fromIndex` so it sits at `toIndex` in the result. Both indexes must be inside
 * the list; anything else is refused rather than clamped, so a stale drag cannot move the wrong row.
 */
export function moveChecklistItem(
  items: ChecklistValue,
  fromIndex: number,
  toIndex: number,
): ChecklistItem[] {
  const last = items.length - 1
  if (!Number.isInteger(fromIndex) || fromIndex < 0 || fromIndex > last)
    invalid('The item to move is not in the list')
  if (!Number.isInteger(toIndex) || toIndex < 0 || toIndex > last)
    invalid('The item cannot be moved there')
  const next = items.slice()
  const [moved] = next.splice(fromIndex, 1)
  if (moved === undefined) invalid('The item to move is not in the list')
  next.splice(toIndex, 0, moved)
  return next
}

const LABELS: Record<ChecklistLocale, (p: ChecklistProgress) => string> = {
  en: (p) => (p.total === 0 ? 'No items' : `${p.done} of ${p.total} done`),
  ar: (p) => (p.total === 0 ? 'لا توجد عناصر' : `${p.done} من ${p.total} منجزة`),
}

/** The progress text shown beside a checklist, in English or Arabic. */
export function checklistLabel(progress: ChecklistProgress, locale: ChecklistLocale): string {
  return LABELS[locale](progress)
}
