/**
 * @file index.ts
 * @description Custom board view store rules (spec 25, PLAT-976).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. A synced task view carries one filter, which cannot express a board whose columns
 * each carry a filter and an apply chip, so the full shape stays device-local until the schema
 * gains a columns column (rule 1). Views validate through core's own schema with kind `custom`
 * (rule 2), one key holds them with a cap of twenty enforced at save time (rules 3-4), and a
 * corrupt record degrades to no custom views (rule 3).
 */
import { narrowBoardView, type BoardView } from '../boards'

export const BOARD_VIEWS_STORAGE_KEY = 'lh-board-views'
export const BOARD_VIEWS_LIMIT = 20

/** The stored row: a core board view whose kind is always `custom` (rule 2). */
export interface StoredBoardView extends BoardView {
  kind: 'custom'
}

/**
 * The stored-row boundary, narrowed by hand (#2089) where it used to extend
 * core's zod schema with a literal kind. A row that is not a board view, or is
 * one whose kind is not `custom`, is refused - the same two refusals the
 * `.extend` made, in the same order.
 */
export function narrowStoredBoardView(input: unknown): StoredBoardView | null {
  const view = narrowBoardView(input)
  if (view === null || view.kind !== 'custom') return null
  return { ...view, kind: 'custom' }
}

/** Device-local until the schema grows a columns column (rule 1). */
export function boardViewsSync(): false {
  return false
}

/** Why the store exists in this shape; a schema change is what retires it (rule 1). */
export function deviceLocalReason(): string {
  return 'task_views rows carry a single filter; a board column carries its own filter and chip'
}

/** A read that finds bad JSON or a wrong shape yields no custom views (rule 3). */
export function parseBoardViews(raw: string | null): StoredBoardView[] {
  if (raw === null || raw === '') return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  return parsed
    .map((item) => narrowStoredBoardView(item))
    .filter((view): view is StoredBoardView => view !== null)
}

/** Save a view, replacing one with the same id and enforcing the cap at save time (rule 4). */
export function saveBoardView(
  views: readonly StoredBoardView[],
  view: StoredBoardView,
): StoredBoardView[] {
  const others = views.filter((item) => item.id !== view.id)
  return [view, ...others].slice(0, BOARD_VIEWS_LIMIT)
}
