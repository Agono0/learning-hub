/**
 * Learning HUB: importing a password manager CSV into the vault (ENC-074).
 * The importer reads the header, proposes a column mapping, validates each
 * row with the item rules and reports counts before anything is written. The
 * write itself is one transaction owned by the caller.
 */
import { validateLogin } from './item-validation'

export const TARGET_FIELDS = ['title', 'username', 'password', 'url', 'notes'] as const
export type TargetField = (typeof TARGET_FIELDS)[number]

/** RFC 4180 parser: quoted fields, doubled quotes, CRLF or LF, embedded newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i]!
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i += 1
        } else quoted = false
      } else field += ch
      continue
    }
    if (ch === '"' && field === '') quoted = true
    else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += ch
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''))
}

const HEADER_HINTS: Record<TargetField, readonly string[]> = {
  title: ['title', 'name', 'item', 'site', 'account'],
  username: ['username', 'user name', 'login', 'login_username', 'email', 'user'],
  password: ['password', 'login_password', 'pass'],
  url: ['url', 'login_uri', 'website', 'web site', 'address'],
  notes: ['notes', 'note', 'extra', 'comments'],
}

export type ColumnMapping = Record<number, TargetField | null>

/** Proposes a mapping from the header row. The person can change each column. */
export function proposeMapping(header: readonly string[]): ColumnMapping {
  const used = new Set<TargetField>()
  const mapping: ColumnMapping = {}
  header.forEach((h, i) => {
    const key = h.trim().toLowerCase()
    const hit = TARGET_FIELDS.find((t) => !used.has(t) && HEADER_HINTS[t].includes(key))
    if (hit) used.add(hit)
    mapping[i] = hit ?? null
  })
  return mapping
}

export type SkipReason = 'missing_title' | 'invalid_item'

export interface PlannedItem {
  line: number
  kind: 'login' | 'note'
  fields: Partial<Record<TargetField, string>>
}

export interface SkippedRow {
  line: number
  reason: SkipReason
  /** Names of the fields that failed, never their values. */
  fields?: string[]
}

export interface ImportPlan {
  items: PlannedItem[]
  skipped: SkippedRow[]
  importCount: number
  skipCount: number
  /** The access log records these as item_created with source csv, never values. */
  logEntries: { action: 'item_created'; source: 'csv'; line: number }[]
}

/**
 * Builds the review. Line numbers are 1-based file lines, so the header is
 * line 1. A row without a title is refused. A row with a title and no
 * password imports as a note. Every row passes the item rules first.
 */
export function planImport(rows: readonly string[][], mapping: ColumnMapping): ImportPlan {
  const items: PlannedItem[] = []
  const skipped: SkippedRow[] = []
  rows.slice(1).forEach((cells, idx) => {
    const line = idx + 2
    const fields: Partial<Record<TargetField, string>> = {}
    for (const [col, target] of Object.entries(mapping)) {
      if (!target) continue
      const v = cells[Number(col)]
      if (v !== undefined && v !== '') fields[target] = target === 'password' ? v : v.trim()
    }
    if (!fields.title) {
      skipped.push({ line, reason: 'missing_title' })
      return
    }
    if (!fields.password) {
      items.push({ line, kind: 'note', fields })
      return
    }
    const v = validateLogin({
      username: fields.username ?? '',
      password: fields.password,
      url: fields.url,
    })
    if (!v.ok) {
      // A login without a username is still a valid import when only that field is empty.
      const onlyUsername = v.errors.every((e) => e.field === 'username' && e.code === 'required')
      if (!onlyUsername) {
        skipped.push({ line, reason: 'invalid_item', fields: v.errors.map((e) => e.field) })
        return
      }
    }
    items.push({ line, kind: 'login', fields })
  })
  return {
    items,
    skipped,
    importCount: items.length,
    skipCount: skipped.length,
    logEntries: items.map((i) => ({ action: 'item_created', source: 'csv', line: i.line })),
  }
}

/** The line shown after a successful import. The file still exists outside the app. */
export const SOURCE_FILE_NOTICE = 'source-file-still-exists-until-deleted'
