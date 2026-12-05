/**
 * Edit history for the builder (VTB-210). Every edit is a named command that
 * produces a patch. A transaction groups the patches of one user action, keeps
 * the inverse so undo is exact, and carries `actor` and `time` so a later
 * collaboration feature can merge them (VTB-290). A patch that would make the
 * document invalid is rejected before it applies and nothing changes.
 */
import { applyPatch, PatchError, type Patch } from './patch'
import {
  validateTemplateDocument,
  type ValidateOptions,
  type ValidationIssue,
} from '../template-doc/validate'
import type { TemplateDocument } from '../template-doc/schema'

export const HISTORY_LIMIT = 200
/** Typing merges into one transaction until a pause of this many ms. */
export const MERGE_WINDOW_MS = 800

export interface Transaction {
  name: string
  patch: Patch
  inverse: Patch
  actor: string
  time: number
  /** Edits with the same key within the merge window become one step. */
  mergeKey?: string
}

export interface CommandResult {
  name: string
  patch: Patch
  mergeKey?: string
}

export interface HistoryState {
  doc: TemplateDocument
  past: Transaction[]
  future: Transaction[]
  /** Bumped by each applied change, undo and redo; the draft revision. */
  revision: number
}

export type ExecuteResult =
  | { ok: true; state: HistoryState }
  | {
      ok: false
      state: HistoryState
      reason: 'patch'
      message: string
      path: readonly (string | number)[]
    }
  | { ok: false; state: HistoryState; reason: 'invalid'; errors: ValidationIssue[] }

export function createHistory(doc: TemplateDocument): HistoryState {
  return { doc, past: [], future: [], revision: 0 }
}

export interface ExecuteOptions {
  actor?: string
  now?: number
  validate?: ValidateOptions
  limit?: number
}

/**
 * Run one command's patch. Validates the result against the document rules
 * before accepting it, so an invalid edit changes nothing (rule 6). A new
 * transaction clears redo (rule 10).
 */
export function execute(
  state: HistoryState,
  cmd: CommandResult,
  opts: ExecuteOptions = {},
): ExecuteResult {
  let applied
  try {
    applied = applyPatch(state.doc, cmd.patch)
  } catch (e) {
    if (e instanceof PatchError)
      return { ok: false, state, reason: 'patch', message: e.message, path: e.path }
    throw e
  }
  const check = validateTemplateDocument(applied.doc, { mode: 'draft', ...opts.validate })
  if (!check.ok) {
    // Only reject errors the edit introduced; a draft may already hold errors.
    const before = new Set(
      validateTemplateDocument(state.doc, { mode: 'draft', ...opts.validate }).errors.map(
        (e) => `${e.code}|${e.path}|${e.nodeId ?? ''}`,
      ),
    )
    const added = check.errors.filter((e) => !before.has(`${e.code}|${e.path}|${e.nodeId ?? ''}`))
    if (added.length > 0) return { ok: false, state, reason: 'invalid', errors: added }
  }
  const now = opts.now ?? Date.now()
  const limit = opts.limit ?? HISTORY_LIMIT
  const tx: Transaction = {
    name: cmd.name,
    patch: applied.patch,
    inverse: applied.inverse,
    actor: opts.actor ?? 'local',
    time: now,
    mergeKey: cmd.mergeKey,
  }
  const past = state.past.slice()
  const last = past[past.length - 1]
  if (
    last &&
    tx.mergeKey &&
    last.mergeKey === tx.mergeKey &&
    last.actor === tx.actor &&
    now - last.time <= MERGE_WINDOW_MS
  ) {
    past[past.length - 1] = {
      ...last,
      patch: [...last.patch, ...tx.patch],
      inverse: [...tx.inverse, ...last.inverse],
      time: now,
    }
  } else {
    past.push(tx)
    if (past.length > limit) past.splice(0, past.length - limit)
  }
  return { ok: true, state: { doc: applied.doc, past, future: [], revision: state.revision + 1 } }
}

/** Undo the last transaction. The whole transaction reverts together. */
export function undo(state: HistoryState): HistoryState {
  const tx = state.past[state.past.length - 1]
  if (!tx) return state
  const applied = applyPatch(state.doc, tx.inverse)
  return {
    doc: applied.doc,
    past: state.past.slice(0, -1),
    future: [tx, ...state.future],
    revision: state.revision + 1,
  }
}

export function redo(state: HistoryState): HistoryState {
  const tx = state.future[0]
  if (!tx) return state
  const applied = applyPatch(state.doc, tx.patch)
  return {
    doc: applied.doc,
    past: [...state.past, tx],
    future: state.future.slice(1),
    revision: state.revision + 1,
  }
}

export const canUndo = (s: HistoryState) => s.past.length > 0
export const canRedo = (s: HistoryState) => s.future.length > 0

/** Names of the last `n` transactions, newest first, for the history popover. */
export function recentNames(s: HistoryState, n = 20): string[] {
  return s.past
    .slice(-n)
    .map((t) => t.name)
    .reverse()
}
