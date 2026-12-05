/**
 * Incremental link index update on save (spec KNW-241).
 *
 * Every function here builds the plan for one save, rename, delete or block
 * move. The plan is a list of typed operations that the caller runs inside the
 * save transaction, so the body and its index rows commit together or not at
 * all. Nothing here touches a database or writes SQL.
 */
import { rowKey, type IndexRow } from './storage'

/** What changed in one save. */
export interface SaveChange {
  pageId: string
  bodyChanged: boolean
  propertyChanged: boolean
  /** Hash of the body after the save. */
  contentHash: string
}

export type IndexWork = 'none' | 'property-rows' | 'full-reparse'

/** A body change re-parses the whole body, because a link may have moved. */
export function indexWorkFor(change: SaveChange): IndexWork {
  if (change.bodyChanged) return 'full-reparse'
  if (change.propertyChanged) return 'property-rows'
  return 'none'
}

export type IndexOp =
  | { kind: 'delete-page-rows'; pageId: string }
  | { kind: 'insert-rows'; pageId: string; rows: readonly IndexRow[] }
  | { kind: 'retarget-rows'; fromPageId: string; toPageId: string; count: number }
  | { kind: 'mark-unresolved'; targetPageId: string; count: number }
  | { kind: 'move-block'; blockId: string; fromPageId: string; toPageId: string }

export interface SavePlan {
  work: IndexWork
  ops: IndexOp[]
  rowCount: number
}

/**
 * Plan one save. A full re-parse deletes the page's rows and inserts the parsed
 * ones in the same transaction; a property only save touches property rows and
 * leaves link rows alone.
 */
export function planSave(change: SaveChange, parsedRows: readonly IndexRow[]): SavePlan {
  const work = indexWorkFor(change)
  if (work === 'none') return { work, ops: [], rowCount: 0 }
  if (work === 'property-rows') {
    const rows = parsedRows.filter((row) => row.linkType === 'mention')
    return {
      work,
      ops: [{ kind: 'insert-rows', pageId: change.pageId, rows }],
      rowCount: rows.length,
    }
  }
  return {
    work,
    ops: [
      { kind: 'delete-page-rows', pageId: change.pageId },
      { kind: 'insert-rows', pageId: change.pageId, rows: parsedRows },
    ],
    rowCount: parsedRows.length,
  }
}

export interface RenameInput {
  pageId: string
  newTitle: string
  /** Rows that point at the renamed page, from any source page. */
  inbound: readonly IndexRow[]
}

export interface RenamePlan {
  ops: IndexOp[]
  count: number
  changeLog: { key: string; params: { pageId: string; title: string; count: number } }
}

/** A rename retargets every inbound row in one statement and records the count. */
export function planRename(input: RenameInput): RenamePlan {
  const count = input.inbound.length
  return {
    ops:
      count > 0
        ? [{ kind: 'retarget-rows', fromPageId: input.pageId, toPageId: input.pageId, count }]
        : [],
    count,
    changeLog: {
      key: 'index.rename.retargeted',
      params: { pageId: input.pageId, title: input.newTitle, count },
    },
  }
}

export interface DeletePlan {
  ops: IndexOp[]
  unresolved: number
}

/**
 * A delete removes the page's own rows and marks inbound links unresolved in
 * the same transaction, so a report run right after the delete is correct.
 */
export function planDelete(input: {
  pageId: string
  ownRows: readonly IndexRow[]
  inboundRows: readonly IndexRow[]
}): DeletePlan {
  const unresolved = input.inboundRows.length
  const ops: IndexOp[] = [{ kind: 'delete-page-rows', pageId: input.pageId }]
  if (unresolved > 0) {
    ops.push({ kind: 'mark-unresolved', targetPageId: input.pageId, count: unresolved })
  }
  return { ops, unresolved }
}

export interface BlockMovePlan {
  ops: IndexOp[]
  moved: number
}

/**
 * A block moving to another page updates the block's page id and leaves the
 * block's own links intact, because the block keeps its id.
 */
export function planBlockMove(input: {
  blockId: string
  fromPageId: string
  toPageId: string
  blockRows: readonly IndexRow[]
}): BlockMovePlan {
  return {
    ops: [
      {
        kind: 'move-block',
        blockId: input.blockId,
        fromPageId: input.fromPageId,
        toPageId: input.toPageId,
      },
    ],
    moved: input.blockRows.length,
  }
}

/**
 * Two saves of one page in quick succession are serialized per page id, so the
 * later body wins. Returns the saves to run, in order, one per page.
 */
export function serializeSaves(
  saves: readonly { pageId: string; seq: number }[],
): { pageId: string; seq: number }[] {
  const last = new Map<string, { pageId: string; seq: number }>()
  for (const save of saves) {
    const seen = last.get(save.pageId)
    if (!seen || save.seq > seen.seq) last.set(save.pageId, save)
  }
  return [...last.values()].sort((a, b) => a.seq - b.seq)
}

/** One save's outcome: a failed index update rolls the save back with a reason. */
export function saveOutcome(result: {
  ok: boolean
  reason?: string
}): { committed: true } | { committed: false; key: string; params: { reason: string } } {
  if (result.ok) return { committed: true }
  return {
    committed: false,
    key: 'index.save.rolled-back',
    params: { reason: result.reason ?? 'unknown' },
  }
}

/** Rows a rename has to touch, for the change log and the tests. */
export function inboundRowKeys(rows: readonly IndexRow[]): string[] {
  return rows.map((row) => rowKey(row))
}
