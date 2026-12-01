/**
 * Selecting many rows at once (LDG-007).
 *
 * "Select all" on a filtered list of fifty thousand rows is a dangerous verb, because it can mean the
 * twenty on screen or every matching row. The count is always stated, the wider scope is capped, the
 * wider scope warns first, and every select-all can be undone in one action.
 *
 * What it does not do: it does not touch any row. It describes the selection the interface then makes.
 */

/** Which rows a select-all covers. */
export type SelectScope = 'loaded' | 'matching'

/** The most rows a single select-all will cover (LDG-007 rule 3). */
export const SELECT_CAP = 5000

/** The selection a select-all asks for. */
export interface SelectAllPlan {
  scope: SelectScope
  /** How many rows the action will select. */
  count: number
  /** True when the cap reduced the count below the matching total. */
  capped: boolean
  /** True when the reader must be warned before the action runs (LDG-007 rule 2). */
  needsWarning: boolean
}

/**
 * Plan a select-all (LDG-007 rules 1 to 3).
 *
 * Loaded-only never needs a warning: the reader can see those rows. Selecting every matching row does,
 * because most of them are off screen, and the warning has to carry the count. Past the cap the plan
 * says so instead of quietly selecting fewer rows than the reader asked for.
 */
export function planSelectAll(opts: {
  loaded: number
  matching: number
  scope: SelectScope
  cap?: number
}): SelectAllPlan {
  const cap = Math.max(0, Math.floor(opts.cap ?? SELECT_CAP))
  const loaded = Math.max(0, Math.floor(opts.loaded))
  const matching = Math.max(0, Math.floor(opts.matching))
  if (opts.scope === 'loaded') {
    return {
      scope: 'loaded',
      count: Math.min(loaded, cap),
      capped: loaded > cap,
      needsWarning: false,
    }
  }
  const wanted = Math.min(matching, cap)
  return {
    scope: 'matching',
    count: wanted,
    capped: matching > cap,
    needsWarning: matching > loaded,
  }
}

/** A selection that can be taken back in one action (LDG-007 rule 4). */
export interface SelectionSnapshot {
  ids: string[]
}

/** What the undo control says, including how many rows it restores. */
export function undoLabel(previous: SelectionSnapshot): {
  key: string
  params: Record<string, number>
} {
  return { key: 'a16.large.undoSelection', params: { count: previous.ids.length } }
}

/**
 * Undo a select-all by returning to the selection from before it (LDG-007 rule 4).
 *
 * A copy, so the caller cannot mutate the snapshot it handed in and leave the undo control pointing at
 * a selection that no longer exists.
 */
export function undoSelection(previous: SelectionSnapshot): string[] {
  return [...previous.ids]
}
