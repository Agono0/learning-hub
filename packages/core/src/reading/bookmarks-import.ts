/**
 * Import a browser bookmarks file into the reading queue (spec 18/06 RWF-011).
 *
 * Every browser exports bookmarks as the same HTML: `<DT><H3>` opens a folder, `<DL>` nests, and
 * `<DT><A HREF>` is one bookmark. That format is old enough that the parsers disagree about quoting,
 * entities and unclosed tags, so this reads it line by line rather than through a DOM: an export
 * from a phone browser has tags on their own lines and one from a desktop browser packs them, and a
 * regular expression that tolerates both is what actually survives real files.
 *
 * Four rules shape the result (RWF-011):
 *
 *  1. Read the URL, the title and the folder; nothing else is taken from the file.
 *  2. Duplicates are decided by the normalized URL from CLP-007, so `?utm_source=` does not make a
 *     second copy of the same page.
 *  3. A folder name that matches one of the four reasons becomes that reason; anything else leaves the
 *     item without one.
 *  4. Nothing is fetched. A title comes from the file, and a bookmark with no title is kept under its
 *     host rather than being dropped or looked up.
 *
 * Pure string work: the importer is the same in the web app, the native apps and the CLI.
 */
import { normalizeUrl } from '../capture/url-normalize'
import {
  MAX_QUEUE_ITEMS,
  READING_REASONS,
  normalizeReason,
  queueKey,
  type QueueDraft,
  type ReadingReason,
} from './inbox'

/** One bookmark read from the file, before it becomes a queue draft. */
export interface BookmarkEntry {
  title: string
  url: string
  /** The folder path the bookmark sat in, joined with " / ", or null at the top level. */
  folder: string | null
  /** `ADD_DATE` in seconds, as an ISO string, or null when the file has none. */
  addedAt: string | null
}

export interface BookmarksParseResult {
  entries: BookmarkEntry[]
  /** Every folder seen, in first-seen order, for the import summary. */
  folders: string[]
  /** Links whose address is not a web page (javascript:, place:, data:, chrome:, file: …). */
  skipped: number
  /** Links that repeat an earlier link once normalized (rule 2). */
  duplicates: number
  /** True when the file had more usable links than the cap allowed. */
  truncated: boolean
}

/** The most links one import takes, so a 40k-bookmark export cannot fill the queue in one call. */
export const MAX_IMPORTED_BOOKMARKS = 1000

/**
 * Folder names that mean one of the four reasons (rule 3). Matching is on the folder's own name,
 * trimmed and lowercased, and Arabic spellings are listed beside the English ones so an export made
 * in an Arabic browser lands in the same groups.
 */
export const FOLDER_REASON_NAMES: Record<ReadingReason, readonly string[]> = {
  this_week: ['this week', 'read this week', 'weekly', 'week', 'هذا الأسبوع', 'الأسبوع', 'أسبوع'],
  reference: ['reference', 'references', 'research', 'sources', 'مراجع', 'مرجع', 'بحث'],
  course: ['course', 'courses', 'class', 'classes', 'study', 'مقرر', 'مقررات', 'دراسة'],
  fun: ['fun', 'leisure', 'entertainment', 'reading for fun', 'ترفيه', 'متعة', 'للمتعة'],
}

const NON_WEB_SCHEMES = [
  'javascript:',
  'place:',
  'data:',
  'chrome:',
  'about:',
  'file:',
  'mailto:',
  'edge:',
  'brave:',
  'view-source:',
]

/** The named entities an export actually contains; numeric ones are handled separately. */
const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

/** Decode the entities a bookmarks export writes, including numeric ones (rule 1, Arabic titles). */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const code = Number.parseInt(body.slice(2), 16)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : whole
    }
    if (body.startsWith('#')) {
      const code = Number.parseInt(body.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : whole
    }
    return ENTITIES[body.toLowerCase()] ?? whole
  })
}

/** Rule 3: the reason a folder name stands for, or null when it stands for nothing. */
export function folderReason(folder: string | null): ReadingReason | null {
  if (folder === null) return null
  const parts = folder.split('/')
  const last = (parts[parts.length - 1] ?? '').trim().toLowerCase()
  if (last === '') return null
  const bare = last.startsWith('ال') ? last.slice(2) : last
  for (const reason of READING_REASONS) {
    const names = FOLDER_REASON_NAMES[reason]
    if (names.includes(last) || names.includes(bare)) return reason
  }
  return null
}

/** The host a link points at, used as the title when the file has none (rule 4). */
export function hostTitle(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** `ADD_DATE` is Unix seconds in every export; a value that is not a date is left out. */
export function parseAddDate(raw: string | null): string | null {
  if (raw === null) return null
  const seconds = Number.parseInt(raw.trim(), 10)
  if (!Number.isFinite(seconds) || seconds <= 0) return null
  const ms = seconds * 1000
  // A date before 1990 or after 2100 is a different unit (milliseconds, or noise), not a bookmark date.
  if (ms < 631_152_000_000 || ms > 4_102_444_800_000) return null
  return new Date(ms).toISOString()
}

const HREF_RE = /<a\b[^>]*\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/gi
const H3_RE = /<h3\b[^>]*>([\s\S]*?)<\/h3>/i
const ADD_DATE_RE = /\badd_date\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i

/**
 * Parse a bookmarks export (rules 1-4). Line-based, with the tag itself matched wherever it appears,
 * so a file that puts every tag on its own line and a file that packs a whole folder on one line both
 * read the same way.
 */
export function parseBookmarksHtml(
  html: string,
  opts: { max?: number } = {},
): BookmarksParseResult {
  const max = opts.max ?? MAX_IMPORTED_BOOKMARKS
  const entries: BookmarkEntry[] = []
  const folders: string[] = []
  const seenUrls = new Set<string>()
  let skipped = 0
  let duplicates = 0
  let truncated = false
  const stack: string[] = []
  // The folder whose `<H3>` was just read; it is pushed when its `<DL>` opens.
  let pendingFolder: string | null = null

  const lines = html.split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    const opensList = /<dl\b/i.test(trimmed)
    const closesList = /<\/dl>/i.test(trimmed)

    if (opensList) {
      if (pendingFolder !== null) {
        stack.push(pendingFolder)
        pendingFolder = null
      }
    }

    const heading = H3_RE.exec(trimmed)
    if (heading) {
      const name = decodeEntities(heading[1]!.replace(/<[^>]*>/g, '')).trim()
      pendingFolder = name === '' ? null : name
      const path = [...stack, name].filter((part) => part !== '').join(' / ')
      if (path !== '' && !folders.includes(path)) folders.push(path)
    }

    // A single line can carry several bookmarks (a packed export); read every anchor on it.
    HREF_RE.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = HREF_RE.exec(trimmed)) !== null) {
      const rawHref = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '').trim()
      const tag = match[0]
      const after = trimmed.slice(match.index + tag.length)
      const closing = after.search(/<\/a>/i)
      const inner = closing === -1 ? '' : after.slice(0, closing)
      const title = decodeEntities(inner.replace(/<[^>]*>/g, '')).trim()
      const lower = rawHref.toLowerCase()
      if (rawHref === '' || NON_WEB_SCHEMES.some((scheme) => lower.startsWith(scheme))) {
        skipped += 1
        continue
      }
      const url = rawHref
      const key = normalizeUrl(url).normalized
      if (seenUrls.has(key)) {
        duplicates += 1
        continue
      }
      if (entries.length >= max) {
        truncated = true
        continue
      }
      seenUrls.add(key)
      const addDate = ADD_DATE_RE.exec(tag)
      const folderPath = stack.length > 0 ? stack.join(' / ') : null
      entries.push({
        title: title === '' ? hostTitle(url) : title,
        url,
        folder: folderPath,
        addedAt: parseAddDate(addDate?.[2] ?? addDate?.[3] ?? addDate?.[4] ?? null),
      })
    }
    if (closesList && !opensList) stack.pop()
  }

  return { entries, folders, skipped, duplicates, truncated }
}

export interface BookmarksImportSummary {
  /** What would be saved, already deduped against the queue and inside the file. */
  drafts: QueueDraft[]
  /** Links added to the queue. */
  added: number
  /** Links skipped because the queue or the file already had them (rule 2). */
  skippedDuplicates: number
  /** Links that could not be used at all: not a web page, or an unreadable address. */
  failed: number
  folders: string[]
  truncated: boolean
}

/**
 * Turn a parsed file into queue drafts, dropping anything the queue already holds (rule 2) and
 * applying the folder's reason (rule 3). `existing` is the queue's current keys, so an import twice
 * in a row adds nothing the second time.
 */
export function planBookmarksImport(
  parsed: BookmarksParseResult,
  existing: readonly string[] = [],
  opts: { defaultReason?: ReadingReason | null; cap?: number } = {},
): BookmarksImportSummary {
  const cap = opts.cap ?? MAX_QUEUE_ITEMS
  const known = new Set(existing)
  const drafts: QueueDraft[] = []
  let skippedDuplicates = parsed.duplicates
  let failed = parsed.skipped
  for (const entry of parsed.entries) {
    const key = queueKey({ url: entry.url, title: entry.title })
    if (known.has(key)) {
      skippedDuplicates += 1
      continue
    }
    if (drafts.length >= cap) {
      failed += 1
      continue
    }
    known.add(key)
    drafts.push({
      title: entry.title,
      url: entry.url,
      reason: normalizeReason(folderReason(entry.folder) ?? opts.defaultReason ?? null),
      folder: entry.folder,
      addedAt: entry.addedAt ?? undefined,
    })
  }
  return {
    drafts,
    added: drafts.length,
    skippedDuplicates,
    failed,
    folders: parsed.folders,
    truncated: parsed.truncated,
  }
}
