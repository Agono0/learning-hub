/**
 * DBS-309: read an .xlsx workbook into plain text rows.
 *
 * An .xlsx file is a ZIP of XML parts. This reader opens it with the bounded
 * ZIP reader (untrusted input: size, entry count and inflate ratio are capped),
 * then reads only the parts that carry data: the workbook (sheet names and the
 * date system), its relationships, the shared strings, the styles (to tell a
 * date from a number) and each worksheet.
 *
 * Cells become the strings the CSV import path already understands, so the
 * mapping step, preview, duplicates, error report and Undo are the existing
 * ones:
 *  - numbers as plain numbers; booleans as `true` / `false`;
 *  - dates (a number with a date format) as ISO `YYYY-MM-DD`, or
 *    `YYYY-MM-DDTHH:MM` when the cell has a time of day, converted with the
 *    workbook's own date system (1900 or 1904);
 *  - formulas as their last calculated value, never the formula text;
 *  - error cells (`#N/A` and the like) as empty, with a warning;
 *  - merged ranges keep the value in the top-left cell only, the other cells
 *    are empty (a warning says how many ranges were unmerged);
 *  - comments, colours and other formatting are ignored.
 *
 * No `node:*` imports; runs in the browser and on the server.
 */
import { strFromU8 } from 'fflate'
import { ArchiveLimitError, openBoundedZip, type ArchiveLimits } from '../archive-limits'
import { DatabaseError } from './types'

const MiB = 1024 * 1024
export const XLSX_LIMITS: ArchiveLimits = {
  maxInputBytes: 20 * MiB,
  maxEntryBytes: 32 * MiB,
  maxEntries: 2000,
  maxTotalBytes: 64 * MiB,
}
/** Rows and columns read per sheet; the importer applies its own, smaller row limit after this. */
const MAX_ROWS = 50_000
const MAX_COLUMNS = 200

export type XlsxWarningKind = 'error_cell' | 'merged' | 'fake_leap_day' | 'truncated'
export interface XlsxWarning {
  sheet: string
  kind: XlsxWarningKind
  count: number
}
export interface XlsxSheet {
  name: string
  /** Dense rows of strings, trailing empty rows and columns removed. */
  rows: string[][]
  warnings: XlsxWarning[]
}
export interface XlsxWorkbook {
  sheets: XlsxSheet[]
  /** 1900 (Windows default) or 1904 (old Mac Excel); read from the workbook. */
  dateSystem: 1900 | 1904
}

const ENTITY = /&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g
function decodeXml(s: string): string {
  return s.replace(ENTITY, (_, e: string) => {
    if (e === 'amp') return '&'
    if (e === 'lt') return '<'
    if (e === 'gt') return '>'
    if (e === 'quot') return '"'
    if (e === 'apos') return "'"
    const code = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
  })
}
/** Value of one attribute in a tag's attribute text, or undefined. */
function attr(tag: string, name: string): string | undefined {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*"([^"]*)"`).exec(tag)
  return m ? decodeXml(m[1]) : undefined
}
/** Text of every `<t>` in a fragment, joined (rich text runs), skipping phonetic hints. */
function textOf(fragment: string): string {
  const clean = fragment.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')
  let out = ''
  for (const m of clean.matchAll(/<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g))
    out += decodeXml(m[1] ?? '')
  return out
}

/** Excel built-in number formats that show a date or time. */
const BUILTIN_DATE_FORMATS = new Set([
  14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51,
  52, 53, 54, 55, 56, 57, 58,
])
/** A custom format is a date when, outside quotes, brackets and escapes, it has d, m, y, h or s. */
function isDateFormatCode(code: string): boolean {
  const stripped = code
    .replace(/"[^"]*"/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\\./g, '')
    .replace(/_./g, '')
  const section = stripped.split(';')[0]
  return /[dmyhs]/i.test(section) && !/^[#0?.,%E+\-\s()$]*$/.test(section)
}

function readStyleDates(styles: string | null): boolean[] {
  if (!styles) return []
  const custom = new Map<number, boolean>()
  for (const m of styles.matchAll(/<numFmt\b([^>]*?)\/?>/g)) {
    const id = Number(attr(m[1], 'numFmtId'))
    const code = attr(m[1], 'formatCode')
    if (Number.isFinite(id) && code !== undefined) custom.set(id, isDateFormatCode(code))
  }
  const block = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] ?? ''
  const out: boolean[] = []
  for (const m of block.matchAll(/<xf\b([^>]*?)(?:\/>|>)/g)) {
    const id = Number(attr(m[1], 'numFmtId') ?? 0)
    out.push(custom.get(id) ?? BUILTIN_DATE_FORMATS.has(id))
  }
  return out
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0')
/**
 * Serial day number to ISO. 1900 system: serial 1 is 1900-01-01, and Excel
 * wrongly counts a 1900-02-29, so serials from 61 on are days after 1899-12-30
 * and serial 60 (the fake day) has no real date. 1904 system: serial 0 is
 * 1904-01-01. Returns null for a serial with no date.
 */
export function excelSerialToIso(serial: number, system: 1900 | 1904): string | null {
  if (!Number.isFinite(serial) || serial < 0 || serial > 2_958_465) return null
  const days = Math.floor(serial)
  const fraction = serial - days
  let ms: number
  if (system === 1904) ms = Date.UTC(1904, 0, 1) + days * 86_400_000
  else if (days === 60) return null
  else if (days < 60) ms = Date.UTC(1899, 11, 31) + days * 86_400_000
  else ms = Date.UTC(1899, 11, 30) + days * 86_400_000
  // Round the time of day to the minute; 23:59:59.9 must not roll a day silently.
  let minutes = Math.round(fraction * 1440)
  if (minutes >= 1440) {
    minutes = 0
    ms += 86_400_000
  }
  const d = new Date(ms)
  const date = `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  return minutes === 0 ? date : `${date}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

/** Column letters ("AB") to a zero-based index. */
function columnIndex(letters: string): number {
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}
function cellRef(ref: string): { col: number; row: number } | null {
  const m = /^([A-Z]{1,3})(\d{1,7})$/.exec(ref)
  return m ? { col: columnIndex(m[1]), row: Number(m[2]) - 1 } : null
}

function numberText(v: string): string {
  const n = Number(v)
  return Number.isFinite(n) ? String(n) : v
}

function readSheet(
  name: string,
  xml: string,
  shared: string[],
  styleDates: boolean[],
  system: 1900 | 1904,
): XlsxSheet {
  const grid: string[][] = []
  const counts = { error_cell: 0, merged: 0, fake_leap_day: 0, truncated: 0 }
  let nextRow = 0
  for (const rowMatch of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rowNumber = attr(rowMatch[1], 'r')
    const rowIndex = rowNumber ? Number(rowNumber) - 1 : nextRow
    nextRow = rowIndex + 1
    if (rowIndex >= MAX_ROWS) {
      counts.truncated++
      break
    }
    let nextCol = 0
    for (const c of (rowMatch[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = attr(c[1], 'r')
      const pos = ref ? cellRef(ref) : null
      const col = pos ? pos.col : nextCol
      nextCol = col + 1
      if (col >= MAX_COLUMNS) {
        counts.truncated++
        continue
      }
      const type = attr(c[1], 't') ?? 'n'
      const body = c[2] ?? ''
      const v = /<v\b[^>]*?(?:\/>|>([\s\S]*?)<\/v>)/.exec(body)?.[1]
      const raw = v === undefined ? undefined : decodeXml(v)
      let text = ''
      if (type === 's') text = raw !== undefined ? (shared[Number(raw)] ?? '') : ''
      else if (type === 'inlineStr') text = textOf(/<is\b[\s\S]*?<\/is>/.exec(body)?.[0] ?? '')
      else if (type === 'str') text = raw ?? ''
      else if (type === 'b') text = raw === '1' ? 'true' : raw === '0' ? 'false' : ''
      else if (type === 'e') {
        counts.error_cell++
      } else if (type === 'd') text = raw ?? ''
      else if (raw !== undefined && raw !== '') {
        const style = Number(attr(c[1], 's') ?? 0)
        if (styleDates[style]) {
          const iso = excelSerialToIso(Number(raw), system)
          if (iso === null) {
            if (system === 1900 && Math.floor(Number(raw)) === 60) counts.fake_leap_day++
            text = numberText(raw)
          } else text = iso
        } else text = numberText(raw)
      }
      if (text === '') continue
      ;(grid[rowIndex] ??= [])[col] = text
    }
  }
  // Unmerge: the value stays in the top-left cell; the covered cells were never written.
  counts.merged = [...xml.matchAll(/<mergeCell\b[^>]*?\sref="[^"]+"/g)].length
  const rows: string[][] = []
  let width = 0
  for (let i = 0; i < grid.length; i++) {
    const r = grid[i] ?? []
    for (let j = 0; j < r.length; j++) if (r[j] !== undefined) width = Math.max(width, j + 1)
  }
  for (let i = 0; i < grid.length; i++)
    rows.push(Array.from({ length: width }, (_, j) => grid[i]?.[j] ?? ''))
  while (rows.length && rows[rows.length - 1].every((c) => c === '')) rows.pop()
  const warnings: XlsxWarning[] = (Object.keys(counts) as XlsxWarningKind[])
    .filter((kind) => counts[kind] > 0)
    .map((kind) => ({ sheet: name, kind, count: counts[kind] }))
  return { name, rows, warnings }
}

/** Resolve a relationship target ("worksheets/sheet1.xml" or "/xl/worksheets/sheet1.xml") to a zip name. */
function partName(target: string): string {
  const t = target.replace(/^\.\//, '')
  return t.startsWith('/') ? t.slice(1) : `xl/${t}`
}

export function readXlsx(bytes: Uint8Array): XlsxWorkbook {
  let zip
  try {
    zip = openBoundedZip(bytes, XLSX_LIMITS)
  } catch (e) {
    if (e instanceof ArchiveLimitError)
      throw new DatabaseError(
        'bad_xlsx',
        e.code === 'limit' ? 'The Excel file is too large' : 'This is not a valid .xlsx file',
      )
    throw e
  }
  const part = (name: string): string | null => (zip.has(name) ? strFromU8(zip.read(name)) : null)
  const workbook = part('xl/workbook.xml')
  if (!workbook) throw new DatabaseError('bad_xlsx', 'This is not a valid .xlsx file')
  const rels = new Map<string, string>()
  for (const m of (part('xl/_rels/workbook.xml.rels') ?? '').matchAll(
    /<Relationship\b([^>]*?)\/?>/g,
  )) {
    const id = attr(m[1], 'Id')
    const target = attr(m[1], 'Target')
    if (id && target) rels.set(id, partName(target))
  }
  const sharedXml = part('xl/sharedStrings.xml') ?? ''
  const shared = [...sharedXml.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map((m) =>
    textOf(m[1] ?? ''),
  )
  const styleDates = readStyleDates(part('xl/styles.xml'))
  const system: 1900 | 1904 = /<workbookPr\b[^>]*\sdate1904="(?:1|true)"/.test(workbook)
    ? 1904
    : 1900
  const sheets: XlsxSheet[] = []
  for (const m of workbook.matchAll(/<sheet\b([^>]*?)\/?>/g)) {
    const name = attr(m[1], 'name')
    const target = rels.get(attr(m[1], 'r:id') ?? '')
    const state = attr(m[1], 'state')
    if (!name || !target || state === 'hidden' || state === 'veryHidden') continue
    const xml = part(target)
    if (xml === null) continue
    sheets.push(readSheet(name, xml, shared, styleDates, system))
  }
  if (!sheets.length) throw new DatabaseError('bad_xlsx', 'The workbook has no visible sheets')
  return { sheets, dateSystem: system }
}

/** One sheet as comma-separated text (RFC 4180 quoting), ready for the CSV import path. */
export function sheetToCsv(sheet: XlsxSheet): string {
  const cell = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  return sheet.rows.map((r) => r.map(cell).join(',')).join('\r\n')
}
