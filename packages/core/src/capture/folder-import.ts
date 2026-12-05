/**
 * Import from plain folders (spec 17.25 RLS-007).
 *
 * A chosen folder of text and Markdown files becomes captures, with a preview first. The caller
 * lists the files the OS picker gave it (name and raw bytes); this module decodes each one,
 * detects duplicates by content hash, and returns the preview (counts and names) and then the
 * captures to create. Files are copied, never moved or changed (rule 3): nothing here has a way to
 * write back. Failed files are listed with a reason (rule 5). Encoding is detected with UTF-8
 * preferred (rule 6): a BOM is honoured, valid UTF-8 is read as UTF-8, and only bytes that are
 * not valid UTF-8 fall back to Windows-1256 (Arabic), tested on a fixture (unverified on real
 * folders).
 *
 * Pure: hashing is a small FNV-1a over the decoded text, enough to tell identical files apart in
 * one folder. It is not a security hash.
 */

export const TEXT_EXTENSIONS = ['.txt', '.md', '.markdown'] as const
/** One file larger than this is refused with a reason (data size follows the file rules). */
export const MAX_FILE_BYTES = 1_000_000
/** Most files one import takes, so the preview stays small and fast. */
export const MAX_FILES = 500

export interface FolderFile {
  /** Path inside the chosen folder, with `/` separators. */
  path: string
  bytes: Uint8Array
}

export type FailReason = 'not-text' | 'too-large' | 'empty' | 'undecodable'

export interface FailedFile {
  path: string
  reason: FailReason
}

export type Encoding = 'utf-8' | 'utf-16le' | 'utf-16be' | 'windows-1256'

export interface PlannedCapture {
  path: string
  /** File name without its folder, used as the capture's source title. */
  title: string
  text: string
  encoding: Encoding
  hash: string
}

export interface FolderPlan {
  captures: PlannedCapture[]
  /** Paths skipped because an earlier file has the same text (rule 4). */
  duplicates: { path: string; sameAs: string }[]
  failed: FailedFile[]
  /** Files beyond MAX_FILES, not read at all. */
  notRead: number
}

// Windows-1256 high half (0x80 to 0xFF) as Unicode, the standard table.
const CP1256 =
  '€پ‚ƒ„…†‡ˆ‰ٹ‹Œچژڈگ‘’“”•–—ک™ڑ›œ‌‍ں ،¢£¤¥¦§¨©ھ«¬\u00AD®¯°±²³´µ¶·¸¹؛»¼½¾؟ہءآأؤإئابةتثجحخدذرزسشصض×طظعغـفقكàلâمنهوçèéêëىيîïًٌٍَôُِ÷ّùْûü‎‏ے'

function decodeCp1256(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b < 0x80 ? String.fromCharCode(b) : CP1256[b - 0x80]!
  return out
}

/** Decode with UTF-8 preferred: BOM first, then strict UTF-8, then Windows-1256. */
export function decodeText(bytes: Uint8Array): { text: string; encoding: Encoding } | null {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { text: new TextDecoder('utf-8').decode(bytes.subarray(3)), encoding: 'utf-8' }
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { text: new TextDecoder('utf-16le').decode(bytes.subarray(2)), encoding: 'utf-16le' }
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { text: new TextDecoder('utf-16be').decode(bytes.subarray(2)), encoding: 'utf-16be' }
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), encoding: 'utf-8' }
  } catch {
    // Not valid UTF-8. A NUL byte means it is binary, not a legacy text file.
    if (bytes.includes(0)) return null
    return { text: decodeCp1256(bytes), encoding: 'windows-1256' }
  }
}

/** FNV-1a 32-bit over the text, as 8 hex digits. */
export function textHash(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

const extOf = (path: string) => {
  const dot = path.lastIndexOf('.')
  return dot < 0 ? '' : path.slice(dot).toLowerCase()
}
const baseOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)

/** Plan the import. Files are visited in path order so the first of a set of duplicates always wins. */
export function planFolderImport(files: readonly FolderFile[]): FolderPlan {
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  const read = sorted.slice(0, MAX_FILES)
  const plan: FolderPlan = {
    captures: [],
    duplicates: [],
    failed: [],
    notRead: Math.max(0, sorted.length - MAX_FILES),
  }
  const seen = new Map<string, string>()
  for (const f of read) {
    if (!(TEXT_EXTENSIONS as readonly string[]).includes(extOf(f.path))) {
      plan.failed.push({ path: f.path, reason: 'not-text' })
      continue
    }
    if (f.bytes.length > MAX_FILE_BYTES) {
      plan.failed.push({ path: f.path, reason: 'too-large' })
      continue
    }
    const decoded = decodeText(f.bytes)
    if (!decoded) {
      plan.failed.push({ path: f.path, reason: 'undecodable' })
      continue
    }
    const text = decoded.text.replace(/\r\n?/g, '\n').trim()
    if (text === '') {
      plan.failed.push({ path: f.path, reason: 'empty' })
      continue
    }
    const hash = textHash(text)
    const first = seen.get(hash)
    if (first) {
      plan.duplicates.push({ path: f.path, sameAs: first })
      continue
    }
    seen.set(hash, f.path)
    plan.captures.push({
      path: f.path,
      title: baseOf(f.path),
      text,
      encoding: decoded.encoding,
      hash,
    })
  }
  return plan
}

/** The preview the wizard shows before anything is created (rule 2). */
export function previewFolderImport(plan: FolderPlan): {
  willImport: number
  duplicates: number
  failed: number
  notRead: number
  names: string[]
} {
  return {
    willImport: plan.captures.length,
    duplicates: plan.duplicates.length,
    failed: plan.failed.length,
    notRead: plan.notRead,
    names: plan.captures.slice(0, 10).map((c) => c.title),
  }
}
