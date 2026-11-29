/**
 * DBS-306 Markdown files as database rows, planned as pure data.
 *
 * One file is one row. The file name (folders and extension removed) is the
 * title. The body goes through the existing Markdown reader in
 * `blocks/markdown.ts` at commit time, so there is no second parser here, and a
 * `[[Name]]` link becomes a page mention that the link index resolves once the
 * pages exist (the "second pass" of the spec is the index rebuild that follows
 * the row inserts).
 *
 * Frontmatter is the only syntax this file reads itself. It reads a small, safe
 * YAML subset: `key: value`, `key: [a, b]`, quoted strings, `- item` lists and
 * `#` comments. A key that names a property (same name, ignoring case) fills it
 * through the CSV import parsers. Every other key, and every value that does not
 * fit its property, is kept as a `key: value` line in the "Frontmatter" text
 * property, so nothing is dropped silently. A file whose frontmatter is not
 * closed imports whole as body text and is reported.
 */
import { sha256Hex } from '../crypto-sync'
import { parseImportCell, DEFAULT_IMPORT_LOCALE, type ImportLocale } from './import-parse'
import { propertySpec } from './properties'
import { DatabaseError, type CellValue, type DatabaseState } from './types'
import { dbAssert } from './validation'

export const MARKDOWN_IMPORT_LIMITS = {
  files: 300,
  fileBytes: 512 * 1024,
  totalBytes: 4 * 1024 * 1024,
} as const
export const FRONTMATTER_PROPERTY_NAME = 'Frontmatter'

export interface MarkdownFile {
  /** File name, optionally with the folders it came from. */
  name: string
  text: string
}
export type MarkdownIssueReason =
  'not_markdown' | 'too_large' | 'frontmatter_unclosed' | 'bad_value' | 'unmapped_key'
export interface MarkdownIssue {
  file: string
  reason: MarkdownIssueReason
  key?: string
}
export interface MarkdownImportRow {
  file: string
  title: string
  /** Markdown after the frontmatter; the caller converts it to blocks. */
  body: string
  values: Record<string, CellValue>
  /** `key: value` lines that did not map to a property. */
  frontmatterText: string
}
export interface MarkdownImportPlan {
  fingerprint: string
  rows: MarkdownImportRow[]
  issues: MarkdownIssue[]
  /** Frontmatter keys that went to the Frontmatter property. */
  unmappedKeys: string[]
  /** An existing text property to hold them, or null when one must be created. */
  frontmatterPropertyId: string | null
  /** True when any row has frontmatter text to store. */
  needsFrontmatterProperty: boolean
}

export type Frontmatter = { key: string; value: string | string[] }[]

/** Split a file into frontmatter entries and body. `closed` is false when `---` never ends. */
export function parseFrontmatter(text: string): {
  entries: Frontmatter
  body: string
  closed: boolean
  present: boolean
} {
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = source.split('\n')
  if (lines[0]?.trim() !== '---') return { entries: [], body: source, closed: true, present: false }
  const end = lines.findIndex((l, i) => i > 0 && (l.trim() === '---' || l.trim() === '...'))
  if (end < 0) return { entries: [], body: source, closed: false, present: true }
  const entries: Frontmatter = []
  for (let i = 1; i < end; i++) {
    const line = lines[i]
    if (!line.trim() || line.trim().startsWith('#')) continue
    const m = /^([^\s:#][^:]*?)\s*:\s*(.*)$/.exec(line)
    if (!m) continue
    const key = unquote(m[1])
    const raw = m[2].trim()
    if (raw === '') {
      const items: string[] = []
      while (i + 1 < end && /^\s*-\s+/.test(lines[i + 1])) {
        i++
        items.push(unquote(lines[i].replace(/^\s*-\s+/, '').trim()))
      }
      entries.push({ key, value: items.length ? items : '' })
    } else if (raw.startsWith('[') && raw.endsWith(']')) {
      entries.push({
        key,
        value: raw
          .slice(1, -1)
          .split(',')
          .map((s) => unquote(s.trim()))
          .filter(Boolean),
      })
    } else entries.push({ key, value: unquote(raw) })
  }
  return { entries, body: lines.slice(end + 1).join('\n'), closed: true, present: true }
}
function unquote(s: string): string {
  if (s.length >= 2 && ((s[0] === '"' && s.at(-1) === '"') || (s[0] === "'" && s.at(-1) === "'")))
    return s.slice(1, -1)
  return s
}
const valueText = (v: string | string[]) => (Array.isArray(v) ? v.join('; ') : v)
const norm = (s: string) => s.trim().normalize('NFC').toLowerCase()

/** File name as the row title: folders and the .md or .markdown extension removed. */
export function markdownTitle(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? name
  return base.replace(/\.(md|markdown)$/i, '').trim() || 'Untitled'
}

export function planMarkdownImport(
  state: DatabaseState,
  files: MarkdownFile[],
  locale: ImportLocale = DEFAULT_IMPORT_LOCALE,
): MarkdownImportPlan {
  dbAssert(
    Array.isArray(files) && files.length > 0,
    'empty_import',
    'Choose at least one Markdown file',
  )
  dbAssert(
    files.length <= MARKDOWN_IMPORT_LIMITS.files,
    'row_limit',
    `Import at most ${MARKDOWN_IMPORT_LIMITS.files} files at once`,
  )
  const total = files.reduce((n, f) => n + f.text.length, 0)
  dbAssert(total <= MARKDOWN_IMPORT_LIMITS.totalBytes, 'cell_limit', 'The files are too large')
  const mappable = state.properties.filter(
    (p) => p.deletedAt === null && p.type !== 'title' && !propertySpec(p.type).computed,
  )
  const holder = state.properties.find(
    (p) =>
      p.deletedAt === null && p.type === 'text' && norm(p.name) === norm(FRONTMATTER_PROPERTY_NAME),
  )
  const plan: MarkdownImportPlan = {
    fingerprint: '',
    rows: [],
    issues: [],
    unmappedKeys: [],
    frontmatterPropertyId: holder?.id ?? null,
    needsFrontmatterProperty: false,
  }
  const unmapped = new Set<string>()
  for (const file of files) {
    if (!/\.(md|markdown)$/i.test(file.name)) {
      plan.issues.push({ file: file.name, reason: 'not_markdown' })
      continue
    }
    if (file.text.length > MARKDOWN_IMPORT_LIMITS.fileBytes) {
      plan.issues.push({ file: file.name, reason: 'too_large' })
      continue
    }
    const fm = parseFrontmatter(file.text)
    if (!fm.closed) plan.issues.push({ file: file.name, reason: 'frontmatter_unclosed' })
    const values: Record<string, CellValue> = Object.create(null)
    const leftover: string[] = []
    for (const { key, value } of fm.entries) {
      const p = mappable.find((x) => norm(x.name) === norm(key) && !(x.id in values))
      if (!p) {
        unmapped.add(key)
        leftover.push(`${key}: ${valueText(value)}`)
        continue
      }
      try {
        values[p.id] = parseImportCell(valueText(value), p, locale)
      } catch (e) {
        if (!(e instanceof DatabaseError)) throw e
        plan.issues.push({ file: file.name, reason: 'bad_value', key })
        leftover.push(`${key}: ${valueText(value)}`)
      }
    }
    if (leftover.length) plan.needsFrontmatterProperty = true
    plan.rows.push({
      file: file.name,
      title: markdownTitle(file.name).slice(0, 4096),
      body: fm.body,
      values,
      frontmatterText: leftover.join('\n'),
    })
  }
  plan.unmappedKeys = [...unmapped].sort()
  for (const key of plan.unmappedKeys) plan.issues.push({ file: '', reason: 'unmapped_key', key })
  plan.fingerprint = sha256Hex(
    JSON.stringify({
      properties: state.properties.map((p) => [p.id, p.name, p.type, p.deletedAt]),
      rows: state.rows.length,
      files: files.map((f) => [f.name, sha256Hex(f.text)]),
    }),
  )
  return plan
}
