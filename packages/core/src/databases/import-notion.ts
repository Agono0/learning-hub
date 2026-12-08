/**
 * DBS-307: a Notion export (zip of Markdown and CSV files) read into the
 * Markdown importer's input.
 *
 * Notion's quirks, and what this does about each:
 *  1. File and folder names end in a 32-character id (`Plan abc...def.md`).
 *     The id is dropped from titles. The page title comes from the first
 *     `# Heading` when there is one (the file name is cut short for long
 *     titles), else from the cleaned file name.
 *  2. A database row exports its properties as `Key: value` lines right under
 *     the heading. They become frontmatter, so known properties fill through
 *     the Markdown importer and the rest go to its Frontmatter property.
 *     Comma-separated values for a multi-select property become a list.
 *  3. Dates are written like `@November 2, 2023`; they become ISO dates.
 *  4. Links between pages are relative, URL-encoded paths with the id
 *     (`[text](Folder/Name%20abc...def.md)`). A link to a page that is in the
 *     export becomes a `[[Title]]` link, which the second pass of the Markdown
 *     importer resolves. Links to anything else are left as they are.
 *  5. A zip inside the zip (Notion splits big exports) is opened one level.
 * Images and other assets are not imported; CSV files are counted so the
 * panel can say so. Pure code, no node imports.
 */
import { strFromU8 } from 'fflate'
import { ArchiveLimitError, openBoundedZip, type ArchiveLimits } from '../archive-limits'
import { DatabaseError, type DatabaseState } from './types'
import type { MarkdownFile } from './import-markdown'

const MiB = 1024 * 1024
export const NOTION_LIMITS: ArchiveLimits = {
  maxInputBytes: 100 * MiB,
  maxEntryBytes: 32 * MiB,
  maxEntries: 20_000,
  maxTotalBytes: 128 * MiB,
}

const ID_SUFFIX = /\s[0-9a-f]{32}$/i

/** `Name abc...def` to `Name`, for one path segment with its extension removed. */
export function stripNotionId(stem: string): string {
  return stem.replace(ID_SUFFIX, '')
}
function splitExt(segment: string): [string, string] {
  const m = /^(.*?)(\.[A-Za-z0-9]+)?$/.exec(segment)
  return [m?.[1] ?? segment, m?.[2] ?? '']
}
/** Full path with the id removed from every segment. */
function cleanPath(path: string): string {
  const parts = path.split('/')
  return parts
    .map((seg, i) => {
      if (i < parts.length - 1) return stripNotionId(seg)
      const [stem, ext] = splitExt(seg)
      return stripNotionId(stem) + ext
    })
    .join('/')
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
]
/** `@November 2, 2023` or `November 2, 2023 10:30 AM` to ISO; anything else is returned unchanged. */
export function notionDate(raw: string): string {
  const m = /^@?([A-Za-z]+) (\d{1,2}), (\d{4})(?: (\d{1,2}):(\d{2}) ?(AM|PM))?$/i.exec(raw.trim())
  if (!m) return raw
  const month = MONTHS.indexOf(m[1].toLowerCase())
  const day = Number(m[2])
  if (month < 0 || day < 1 || day > 31) return raw
  const date = `${m[3]}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  if (!m[4]) return date
  let hour = Number(m[4]) % 12
  if (m[6].toUpperCase() === 'PM') hour += 12
  // An ISO timestamp being assembled for the database, not text on a screen: Latin digits.
  return `${date}T${String(hour).padStart(2, '0')}:${m[5]}`
}

const safeTitle = (s: string) => s.replace(/[\\/]/g, '-').trim()

interface Parsed {
  path: string
  title: string
  entries: { key: string; value: string | string[] }[]
  body: string
}

/** Split a Notion page into its heading, its properties block and the body. */
function parsePage(file: MarkdownFile, state: DatabaseState | null): Parsed {
  const lines = file.text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
  const fallback = markdownStem(cleanPath(file.name))
  let i = 0
  while (i < lines.length && !lines[i].trim()) i++
  let title = fallback
  if (/^# /.test(lines[i] ?? '')) {
    title = safeTitle(lines[i].slice(2)) || fallback
    i++
  } else i = 0
  // Properties: "Key: value" lines straight after the heading, up to the first blank line.
  let j = i
  while (j < lines.length && !lines[j].trim()) j++
  const block: string[] = []
  let k = j
  while (k < lines.length && lines[k].trim() && /^[^:\n]{1,100}:(?: .*)?$/.test(lines[k])) {
    block.push(lines[k])
    k++
  }
  const isBlock = block.length > 0 && (k >= lines.length || !lines[k].trim())
  const entries: Parsed['entries'] = []
  if (isBlock) {
    for (const line of block) {
      const at = line.indexOf(':')
      const key = line.slice(0, at).trim()
      const value = notionDate(line.slice(at + 1).trim())
      const property = state?.properties.find(
        (p) =>
          p.deletedAt === null &&
          p.name.normalize('NFC').toLowerCase() === key.normalize('NFC').toLowerCase(),
      )
      // Notion writes multi-select values as "a, b"; the importer wants a list.
      entries.push({
        key,
        value:
          property?.type === 'multi_select'
            ? value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : value,
      })
    }
    i = k
  }
  return { path: file.name, title, entries, body: lines.slice(i).join('\n').replace(/^\n+/, '') }
}
function markdownStem(path: string): string {
  const base = path.split('/').pop() ?? path
  return base.replace(/\.(md|markdown)$/i, '').trim() || 'Untitled'
}

const frontmatter = (entries: Parsed['entries']): string =>
  entries.length === 0
    ? ''
    : `---\n${entries
        .map(({ key, value }) =>
          Array.isArray(value)
            ? `${key}:\n${value.map((v) => `  - ${v}`).join('\n')}`
            : `${key}: ${value}`,
        )
        .join('\n')}\n---\n`

/**
 * Notion Markdown pages to the files the Markdown importer takes. Non-Markdown
 * entries are ignored here (the caller counts them). `state` lets multi-select
 * columns be recognised by property name; without it values stay as text.
 */
export function convertNotionFiles(
  files: MarkdownFile[],
  state: DatabaseState | null = null,
): MarkdownFile[] {
  const pages = files
    .filter((f) => /\.(md|markdown)$/i.test(f.name))
    .map((f) => parsePage(f, state))
  // Final names first, so a link can point at the title the page will really get.
  const byPath = new Map<string, string>()
  const byBase = new Map<string, string | null>()
  for (const p of pages) {
    const folder = cleanPath(p.path).split('/').slice(0, -1)
    const finalName = [...folder, `${p.title}.md`].join('/')
    byPath.set(decodeSafe(p.path).toLowerCase(), p.title)
    const base = decodeSafe(p.path.split('/').pop() ?? p.path).toLowerCase()
    // A file name that appears twice is ambiguous: leave links to it alone.
    byBase.set(base, byBase.has(base) ? null : p.title)
    p.path = finalName
  }
  const resolve = (target: string): string | null => {
    const path = decodeSafe(target.split('#')[0])
      .replace(/^(\.\.?\/)+/, '')
      .toLowerCase()
    if (!path.endsWith('.md')) return null
    const exact = [...byPath.entries()].find(([k]) => k === path || k.endsWith(`/${path}`))
    if (exact) return exact[1]
    return byBase.get(path.split('/').pop() ?? path) ?? null
  }
  return pages.map((p) => ({
    name: p.path,
    text:
      frontmatter(p.entries) +
      p.body.replace(
        /(?<!!)\[([^\]]*)\]\(([^)\s]+)\)/g,
        (whole, _label: string, target: string) => {
          if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return whole
          const title = resolve(target)
          return title ? `[[${title}]]` : whole
        },
      ),
  }))
}
function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

export interface NotionExport {
  files: MarkdownFile[]
  /** CSV database exports in the zip; not imported here. */
  csvFiles: number
  /** Images, PDFs and other attachments; not imported. */
  assets: number
}

/** Read the Markdown pages out of a Notion zip (and one level of zips inside it). */
export function readNotionZip(bytes: Uint8Array, depth = 0): NotionExport {
  let zip
  try {
    zip = openBoundedZip(bytes, NOTION_LIMITS)
  } catch (e) {
    if (e instanceof ArchiveLimitError)
      throw new DatabaseError(
        'bad_notion',
        e.code === 'limit' ? 'The export is too large' : 'This is not a readable Notion export',
      )
    throw e
  }
  const out: NotionExport = { files: [], csvFiles: 0, assets: 0 }
  for (const name of zip.names) {
    if (name.endsWith('/') || name.startsWith('__MACOSX/')) continue
    if (/\.(md|markdown)$/i.test(name)) out.files.push({ name, text: strFromU8(zip.read(name)) })
    else if (/\.csv$/i.test(name)) out.csvFiles++
    else if (/\.zip$/i.test(name) && depth === 0) {
      const inner = readNotionZip(zip.read(name), 1)
      out.files.push(...inner.files)
      out.csvFiles += inner.csvFiles
      out.assets += inner.assets
    } else out.assets++
  }
  if (!out.files.length)
    throw new DatabaseError('bad_notion', 'No Markdown pages were found in this export')
  return out
}
