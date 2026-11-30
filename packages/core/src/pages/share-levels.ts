/**
 * Share dialog layout and levels (spec PGS-320).
 *
 * One dialog says who can do what on a page. The four levels are full access,
 * can edit, can comment and can view, widest first, each with a one line
 * description. The owner is listed first, then people by level, then groups,
 * with a count in the heading. A row says whether its level is direct or
 * inherited from a parent page or a space. The link row comes last. A level
 * change applies at once with a 5 second undo, an email shows only to a viewer
 * who may see member emails, and more than 50 rows load in pages of 50.
 *
 * The role behind each level is the workspace role in
 * `../workspace/capabilities.ts`, so the dialog and the server check the same
 * names.
 */
import type { BuiltinRole } from '../workspace/capabilities'

export type ShareLevel = 'full' | 'edit' | 'comment' | 'view'

export interface ShareLevelDef {
  level: ShareLevel
  role: BuiltinRole
  labelKey: string
  descriptionKey: string
}

/** Dialog order, widest first. */
export const SHARE_LEVELS: readonly ShareLevelDef[] = [
  {
    level: 'full',
    role: 'owner',
    labelKey: 'share.level.full',
    descriptionKey: 'share.level.full.description',
  },
  {
    level: 'edit',
    role: 'editor',
    labelKey: 'share.level.edit',
    descriptionKey: 'share.level.edit.description',
  },
  {
    level: 'comment',
    role: 'commenter',
    labelKey: 'share.level.comment',
    descriptionKey: 'share.level.comment.description',
  },
  {
    level: 'view',
    role: 'viewer',
    labelKey: 'share.level.view',
    descriptionKey: 'share.level.view.description',
  },
]

export const LEVEL_ORDER: readonly ShareLevel[] = SHARE_LEVELS.map((entry) => entry.level)

/** Higher is wider, so the higher of two levels is a comparison, not a list order. */
export function levelRank(level: ShareLevel): number {
  const index = LEVEL_ORDER.indexOf(level)
  return index < 0 ? -1 : LEVEL_ORDER.length - index
}

export function widerLevel(a: ShareLevel, b: ShareLevel): ShareLevel {
  return levelRank(a) >= levelRank(b) ? a : b
}

export function levelForRole(role: BuiltinRole): ShareLevel {
  const found = SHARE_LEVELS.find((entry) => entry.role === role)
  return found ? found.level : 'view'
}

export function roleForLevel(level: ShareLevel): BuiltinRole {
  const found = SHARE_LEVELS.find((entry) => entry.level === level)
  return found ? found.role : 'viewer'
}

export function levelDescriptionKey(level: ShareLevel): string {
  const found = SHARE_LEVELS.find((entry) => entry.level === level)
  return found ? found.descriptionKey : 'share.level.view.description'
}

export type ShareRowSource =
  | { kind: 'direct' }
  | { kind: 'inherited'; from: { kind: 'page' | 'space'; id: string; title: string } }

export interface ShareRow {
  id: string
  kind: 'person' | 'group'
  displayName: string
  /** Stored email; the dialog shows it only to a viewer who may see member emails. */
  email: string | null
  level: ShareLevel
  source: ShareRowSource
  isOwner: boolean
  isGuest: boolean
}

/** Rows per page in the dialog. */
export const SHARE_ROWS_PAGE_SIZE = 50

/** How long the undo for a level change stays offered. */
export const LEVEL_CHANGE_UNDO_MS = 5000

/**
 * Owner first, then people by level widest first, then groups the same way;
 * names break ties so the order is stable between renders.
 */
export function orderShareRows(rows: readonly ShareRow[]): ShareRow[] {
  return [...rows].sort((a, b) => {
    if (a.isOwner !== b.isOwner) return a.isOwner ? -1 : 1
    if (a.kind !== b.kind) return a.kind === 'person' ? -1 : 1
    const byLevel = levelRank(b.level) - levelRank(a.level)
    if (byLevel !== 0) return byLevel
    return a.displayName.localeCompare(b.displayName, 'en')
  })
}

export interface ShareRowsPage {
  items: ShareRow[]
  hasMore: boolean
  nextOffset: number
}

/** 50 rows, then 50 more on Load more. */
export function shareRowsPage(
  rows: readonly ShareRow[],
  offset = 0,
  size = SHARE_ROWS_PAGE_SIZE,
): ShareRowsPage {
  const ordered = orderShareRows(rows)
  const start = Math.max(0, offset)
  const items = ordered.slice(start, start + size)
  const nextOffset = start + items.length
  return { items, hasMore: nextOffset < ordered.length, nextOffset }
}

export interface HeadingCount {
  count: number
  key: 'share.rows.count'
  params: { count: number }
}

export function headingCount(rows: readonly ShareRow[]): HeadingCount {
  return { count: rows.length, key: 'share.rows.count', params: { count: rows.length } }
}

/** An email reaches the dialog only when the viewer may see member emails. */
export function rowEmail(row: ShareRow, canSeeMemberEmails: boolean): string | null {
  return canSeeMemberEmails ? row.email : null
}

export type SourceLabel =
  | { key: 'share.source.direct'; from: null }
  | { key: 'share.source.inherited'; from: { kind: 'page' | 'space'; id: string; title: string } }

/** The inherited label names the parent page or space the level comes from. */
export function sourceLabel(row: ShareRow): SourceLabel {
  if (row.source.kind === 'direct') return { key: 'share.source.direct', from: null }
  return { key: 'share.source.inherited', from: row.source.from }
}

export interface LevelUndo {
  rowId: string
  previous: ShareLevel
  expiresAt: number
}

export type LevelChange =
  | { ok: true; rows: ShareRow[]; undo: LevelUndo }
  | { ok: false; key: 'share.row.unknown' | 'share.owner.level-fixed' }

/**
 * A level change applies at once and offers an undo for 5 seconds. The owner
 * row keeps full access; ownership moves by transfer, not by a level change.
 */
export function changeLevel(input: {
  rows: readonly ShareRow[]
  rowId: string
  level: ShareLevel
  at: number
}): LevelChange {
  const row = input.rows.find((entry) => entry.id === input.rowId)
  if (!row) return { ok: false, key: 'share.row.unknown' }
  if (row.isOwner) return { ok: false, key: 'share.owner.level-fixed' }
  const rows = input.rows.map((entry) =>
    entry.id === input.rowId ? { ...entry, level: input.level } : entry,
  )
  return {
    ok: true,
    rows,
    undo: {
      rowId: input.rowId,
      previous: row.level,
      expiresAt: input.at + LEVEL_CHANGE_UNDO_MS,
    },
  }
}

/** Undo puts the previous level back, and only inside its 5 seconds. */
export function undoLevelChange(input: {
  rows: readonly ShareRow[]
  undo: LevelUndo
  at: number
}): { ok: true; rows: ShareRow[] } | { ok: false; key: 'share.undo.expired' } {
  if (input.at > input.undo.expiresAt) return { ok: false, key: 'share.undo.expired' }
  return {
    ok: true,
    rows: input.rows.map((row) =>
      row.id === input.undo.rowId ? { ...row, level: input.undo.previous } : row,
    ),
  }
}

/** The dialog is a modal: focus trapped, focus on the add field, Escape closes. */
export function dialogFocusPlan(): {
  modal: true
  trapFocus: true
  initialFocus: 'add-field'
  escape: 'close'
} {
  return { modal: true, trapFocus: true, initialFocus: 'add-field', escape: 'close' }
}
