/**
 * Export file names — the one place that turns a title into a download name.
 *
 * Why this exists: the deck export route sanitized names with `[\w -]`, which
 * keeps ASCII only. An Arabic deck name ("مذاكرة الفصل") came out as "deck", so
 * the downloaded file no longer said what it held. The rules here follow spec
 * XAR-004: keep letters and digits in ANY script, remove only what a
 * filesystem or an HTTP header cannot carry, truncate by characters (never
 * split a multi-byte character), and always keep an ASCII fallback for clients
 * that ignore the extended header parameter.
 *
 * Pure string logic — no I/O, no environment access, safe in a browser bundle.
 */

/** Longest display name we hand out, counted in Unicode code points, not bytes. */
export const MAX_FILE_NAME_CHARS = 80

/** Control characters: never valid in a header, and some break file systems. */
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/g
/** Path separators on every OS we ship to; a name must never create a directory. */
const PATH_SEPARATORS = /[/\\]/g
/** Characters Windows refuses in a file name. */
const RESERVED_CHARS = /[<>:"|?*]/g
/**
 * Bidi and zero-width marks are KEPT on purpose (XAR-004 rule 7): removing a
 * right-to-left mark or a zero-width joiner changes how Arabic text renders,
 * so a "safer" name would silently mangle the user's own words.
 */
const BIDI_MARKS = /[\u200c\u200d\u200e\u200f\u202a-\u202e\u2066-\u2069]/

/** One character we allow to survive: a letter or digit in any script. */
const WORD_CHAR = /[\p{L}\p{N}]/u

export interface SanitizeOptions {
  /** Code-point cap for the whole name, extension included. Defaults to 80. */
  maxChars?: number
  /** Extension without the dot ("md", "csv", "zip"). Added after truncation. */
  extension?: string
  /** Base used when the title sanitizes to nothing ("note", "workspace"). */
  fallbackBase?: string
  /** ISO timestamp used in the fallback name, so two empty titles still differ. */
  fallbackDate?: string
  /**
   * Text that must survive the cap, appended after truncation (" (2)"). Its length is
   * reserved inside `maxChars`, so the finished name is at most the cap even when the title
   * alone fills it. The suffix is never the part that gets cut.
   */
  suffix?: string
}

export interface SanitizedFileName {
  /** The name to show the user and to store in the extended header parameter. */
  name: string
  /** ASCII-only fallback for the plain `filename=` parameter. */
  ascii: string
  /** True when sanitizing changed the input, so callers can report the rename. */
  changed: boolean
}

/**
 * Sanitize a title into a file name that keeps the user's own script.
 *
 * Rules, in order:
 * 1. drop control characters, turn path separators and Windows-reserved
 *    characters into spaces (never into nothing — "a/b" becomes "a b", not "ab");
 * 2. keep letters, digits, spaces, `-`, `_`, `.` and bidi/zero-width marks;
 *    everything else (emoji, punctuation) becomes a space;
 * 3. collapse whitespace, trim, and strip leading dots so no hidden file or
 *    ".." can be produced;
 * 4. fall back to `fallbackBase fallbackDate` when nothing is left;
 * 5. truncate to `maxChars` code points while reserving room for the extension.
 */
export function sanitizeFileName(raw: string, opts: SanitizeOptions = {}): SanitizedFileName {
  const maxChars = Math.max(8, opts.maxChars ?? MAX_FILE_NAME_CHARS)
  const extension = (opts.extension ?? '').replace(/^\.+/, '')
  const extensionChars = extension ? extension.length + 1 : 0

  const stripped = raw
    .replace(CONTROL_CHARS, '')
    .replace(PATH_SEPARATORS, ' ')
    .replace(RESERVED_CHARS, ' ')

  let base = ''
  // Iterate by code point so a surrogate pair (an emoji, a rare CJK glyph) is
  // either kept whole or replaced whole — never split into two broken halves.
  for (const ch of stripped) {
    if (WORD_CHAR.test(ch) || ch === ' ' || ch === '-' || ch === '_' || ch === '.') {
      base += ch
    } else if (BIDI_MARKS.test(ch)) {
      base += ch
    } else {
      base += ' '
    }
  }
  base = base
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[.\-]+/, '')
    .trim()

  if (base === '') {
    const fallbackDate = (opts.fallbackDate ?? '').slice(0, 10)
    base = `${opts.fallbackBase ?? 'export'}${fallbackDate ? ` ${fallbackDate}` : ''}`.trim()
  }

  const suffix = opts.suffix ?? ''
  const suffixChars = [...suffix].length
  const budget = Math.max(1, maxChars - extensionChars - suffixChars)
  const truncated = truncateCodePoints(base, budget).trim() || (opts.fallbackBase ?? 'export')

  const name = extension ? `${truncated}${suffix}.${extension}` : `${truncated}${suffix}`
  return { name, ascii: toAsciiFileName(name), changed: name !== raw }
}

/**
 * ASCII-only version of a file name, for the legacy `filename=` parameter.
 *
 * Diacritics are decomposed and dropped ("Café" → "Cafe") so Latin names stay
 * readable; every other non-ASCII character becomes `-`. An empty result falls
 * back to `export` because the header must never carry an empty name.
 */
export function toAsciiFileName(fileName: string): string {
  const ascii = fileName
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, '-')
    .replace(/["\\]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/-+/g, '-')
    .trim()
  return ascii === '' || ascii === '-' ? 'export' : ascii
}

/** Truncate to a code-point budget without ever cutting a character in half. */
export function truncateCodePoints(text: string, maxChars: number): string {
  if (maxChars <= 0) return ''
  let out = ''
  let count = 0
  for (const ch of text) {
    if (count >= maxChars) break
    out += ch
    count += 1
  }
  return out
}

/**
 * `Content-Disposition` value carrying both the ASCII fallback and the UTF-8
 * name (RFC 6266 / RFC 5987), so a modern browser shows "مذاكرة الفصل.md"
 * while an old client still gets a usable ASCII name.
 */
export function contentDisposition(
  fileName: string,
  disposition: 'attachment' | 'inline' = 'attachment',
): string {
  const { ascii } = sanitizeFileName(fileName)
  const encoded = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  )
  return `${disposition}; filename="${ascii}"; filename*=UTF-8''${encoded}`
}

/** Split "report.final.md" into ["report.final", "md"]; a dot-file has no extension. */
function splitExtension(fileName: string): { base: string; extension: string } {
  const dot = fileName.lastIndexOf('.')
  if (dot <= 0 || dot === fileName.length - 1) return { base: fileName, extension: '' }
  return { base: fileName.slice(0, dot), extension: fileName.slice(dot + 1) }
}

/**
 * Make a name distinct from every name already used in the same download set:
 * "Notes.md", "Notes (2).md", "Notes (3).md" … The comparison is
 * case-insensitive because macOS and Windows file systems are.
 *
 * This appends the suffix after whatever it is given, so the result can be longer than the
 * cap. `buildExportFileName` therefore reserves the suffix inside the cap itself and only
 * falls back to this function past ninety-nine collisions, where a timestamp replaces the
 * suffix anyway.
 */
export function uniqueFileName(fileName: string, taken: Iterable<string>): string {
  const used = new Set<string>()
  for (const t of taken) used.add(t.toLowerCase())
  if (!used.has(fileName.toLowerCase())) return fileName
  const { base, extension } = splitExtension(fileName)
  for (let n = 2; n < 100; n += 1) {
    const candidate = `${base} (${n})${extension ? `.${extension}` : ''}`
    if (!used.has(candidate.toLowerCase())) return candidate
  }
  // 99 collisions of one title is not a real scenario; a timestamp keeps the
  // function total instead of looping forever.
  return `${base} ${Date.now()}${extension ? `.${extension}` : ''}`
}

export interface ExportNameInput {
  /** What is being exported; used in the fallback name and the date suffix. */
  kind: 'note' | 'workspace' | 'deck' | 'database'
  /** The user's own title. May be empty or null. */
  title?: string | null
  /** ISO timestamp of the export, used for the fallback and collision suffix. */
  at: string
  /** Extension without the dot. */
  extension: string
  /** Names already used in this download set. */
  taken?: Iterable<string>
}

/**
 * Build the download name for one export.
 *
 * A title is used as authored. When the same title is already taken (a second
 * export of the same note), a `YYYY-MM-DD HHmm` stamp is appended before the
 * numeric uniqueness suffix, so the two files sort next to each other and a
 * person can tell which is newer (XAR-004 rule 5).
 */
export function buildExportFileName(input: ExportNameInput): SanitizedFileName {
  const title = (input.title ?? '').trim()
  const dateStamp = input.at.slice(0, 16).replace('T', ' ').replace(/:/g, '')
  const base = title || `${input.kind} ${input.at.slice(0, 10)}`
  const first = sanitizeFileName(base, {
    extension: input.extension,
    fallbackBase: input.kind,
    fallbackDate: input.at,
  })
  const taken = input.taken ? [...input.taken] : []
  const isTaken = (name: string) => taken.some((t) => t.toLowerCase() === name.toLowerCase())
  if (taken.length === 0 || !isTaken(first.name)) {
    return first
  }
  const dated = sanitizeFileName(`${base} ${dateStamp}`, {
    extension: input.extension,
    fallbackBase: input.kind,
    fallbackDate: input.at,
  })
  if (!isTaken(dated.name)) return { ...dated, changed: true }
  // A repeat needs a suffix, and the suffix is reserved inside the cap rather than appended
  // past it: the cap holds for every title, repeated or not (XAR-004 rule 6). The budget is
  // recomputed per suffix, so " (99)" reserves one character more than " (2)".
  for (let n = 2; n <= 999; n += 1) {
    const candidate = sanitizeFileName(`${base} ${dateStamp}`, {
      extension: input.extension,
      fallbackBase: input.kind,
      fallbackDate: input.at,
      suffix: ` (${n})`,
    })
    if (!isTaken(candidate.name)) return { ...candidate, changed: true }
  }
  // A thousand exports of one title is not a real scenario. A clock keeps the function total,
  // and it is reserved inside the cap like every other suffix, so no branch escapes the cap.
  const stamped = sanitizeFileName(`${base} ${dateStamp}`, {
    extension: input.extension,
    fallbackBase: input.kind,
    fallbackDate: input.at,
    suffix: ` ${Date.now()}`,
  })
  return { ...stamped, changed: true }
}
