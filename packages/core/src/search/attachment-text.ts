/**
 * The text inside an attachment, for search (spec 09 COL-120 and COL-122).
 *
 * A page embeds an attachment as a Markdown image whose address is `lh-file:<id>`, and the
 * bytes live in `workspace_file_blobs`. Nothing read those bytes: a learner could search a
 * word that was written on the page and miss the same word inside the handout attached to
 * it, because the page body only ever carries the address.
 *
 * Three kinds are read here, all without a new dependency:
 *  - Word documents (.docx): a ZIP of XML parts, opened with the bounded ZIP reader the
 *    import paths already use, then the paragraphs of `word/document.xml`.
 *  - the plain-text family (.txt, .md, .markdown, .csv, .tsv, .json): decoded as UTF-8.
 *  - PDFs: the text-showing operators of the content streams (`search/pdf-text.ts`), which is
 *    what a reader could select on the page.
 *
 * Images are deliberately not read: there is no OCR in this package, and text guessed out of a
 * picture would put wrong rows in the index, which is worse for a search than a file it honestly
 * cannot see. A PDF that has no text layer (a scan) is refused the same way, by name.
 *
 * Pure: bytes in, text out. Every attachment is untrusted input, so the archive is read
 * under bounds and the result is capped.
 */
import { strFromU8 } from 'fflate'
import { extractPdfText } from './pdf-text'
import {
  ArchiveLimitError,
  openBoundedZip,
  type ArchiveLimits,
  type BoundedZip,
} from '../archive-limits'

const MiB = 1024 * 1024

/** The most characters one attachment contributes to search. */
export const ATTACHMENT_TEXT_MAX_CHARS = 100_000

/** Bounds for a .docx: 24 MiB in, one part under 8 MiB, 512 entries, 24 MiB read in total. */
const DOCX_LIMITS: ArchiveLimits = {
  maxInputBytes: 24 * MiB,
  maxEntryBytes: 8 * MiB,
  maxEntries: 512,
  maxTotalBytes: 24 * MiB,
}

/** Extensions whose bytes are already text. */
const TEXT_EXTENSIONS = new Set(['txt', 'text', 'md', 'markdown', 'csv', 'tsv', 'json'])

/** Why an attachment has no searchable text. */
export type AttachmentTextFailure =
  | 'unsupported'
  | 'empty'
  | 'too_large'
  | 'corrupt'
  | 'encrypted'
  | 'no-text-layer'
  | 'unreadable-encoding'

export type AttachmentTextResult =
  { ok: true; text: string; truncated: boolean } | { ok: false; reason: AttachmentTextFailure }

function extensionOf(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? ''
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : ''
}

/** Whether this module can read the text of a file with this name. */
export function supportsAttachmentText(name: string): boolean {
  const ext = extensionOf(name)
  return ext === 'docx' || ext === 'pdf' || TEXT_EXTENSIONS.has(ext)
}

const ENTITY = /&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g

/** The five XML entities and numeric references, which is all a .docx part carries. */
function decodeEntities(value: string): string {
  return value.replace(ENTITY, (_, entity: string) => {
    if (entity === 'amp') return '&'
    if (entity === 'lt') return '<'
    if (entity === 'gt') return '>'
    if (entity === 'quot') return '"'
    if (entity === 'apos') return "'"
    const code = entity[1] === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
  })
}

/**
 * One line per paragraph, single spaces, no control characters, capped. The cap is what keeps
 * one attached spreadsheet from filling the index; `truncated` says it happened.
 */
function tidy(raw: string): { text: string; truncated: boolean } {
  const flat = raw
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (flat.length <= ATTACHMENT_TEXT_MAX_CHARS) return { text: flat, truncated: false }
  return { text: flat.slice(0, ATTACHMENT_TEXT_MAX_CHARS).trimEnd(), truncated: true }
}

/**
 * The paragraphs of `word/document.xml` as plain text: every `<w:t>` run joined, a tab for
 * `<w:tab>`, a newline for `<w:br>`. Tracked deletions carry `w:delText`, which is not a run and
 * so is left out, as are field codes (`w:instrText`).
 */
function docxXmlToText(xml: string): string {
  const paragraphs: string[] = []
  for (const chunk of xml.split('</w:p>')) {
    let line = ''
    for (const m of chunk.matchAll(
      /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*?\/>|<w:(?:br|cr)\b[^>]*?\/>/g,
    )) {
      const run = m[1]
      if (run !== undefined) line += decodeEntities(run)
      else line += m[0].startsWith('<w:tab') ? '\t' : '\n'
    }
    const clean = line.replace(/[ \t]+/g, ' ').trim()
    if (clean) paragraphs.push(clean)
  }
  return paragraphs.join('\n')
}

function plainText(bytes: Uint8Array): AttachmentTextResult {
  if (bytes.length === 0) return { ok: false, reason: 'empty' }
  // A NUL byte is what a binary file looks like when someone names it `.txt`; do not index noise.
  if (bytes.includes(0)) return { ok: false, reason: 'unsupported' }
  let decoded: string
  try {
    decoded = new TextDecoder('utf-8').decode(bytes)
  } catch {
    return { ok: false, reason: 'corrupt' }
  }
  const tidied = tidy(decoded.replace(/^\uFEFF/, ''))
  return tidied.text ? { ok: true, ...tidied } : { ok: false, reason: 'empty' }
}

function docxText(bytes: Uint8Array): AttachmentTextResult {
  let zip: BoundedZip
  try {
    zip = openBoundedZip(bytes, DOCX_LIMITS)
  } catch (error) {
    const limit = error instanceof ArchiveLimitError && error.code === 'limit'
    return { ok: false, reason: limit ? 'too_large' : 'corrupt' }
  }
  if (!zip.has('word/document.xml')) return { ok: false, reason: 'corrupt' }
  let xml: string
  try {
    xml = strFromU8(zip.read('word/document.xml'))
  } catch (error) {
    const limit = error instanceof ArchiveLimitError && error.code === 'limit'
    return { ok: false, reason: limit ? 'too_large' : 'corrupt' }
  }
  const tidied = tidy(docxXmlToText(xml))
  return tidied.text ? { ok: true, ...tidied } : { ok: false, reason: 'empty' }
}

/**
 * A PDF's text layer, tidied and capped like every other kind. A PDF whose text layer is empty
 * after tidying is a `no-text-layer`, not an empty file: the bytes were there, the text was not.
 */
function pdfAttachment(bytes: Uint8Array): AttachmentTextResult {
  const result = extractPdfText(bytes)
  if (!result.ok) return { ok: false, reason: result.reason }
  const tidied = tidy(result.text)
  return tidied.text ? { ok: true, ...tidied } : { ok: false, reason: 'no-text-layer' }
}

/**
 * The searchable text of one attachment. Never throws: an attachment that cannot be read comes
 * back with a reason, so a search path can skip it and carry on.
 */
export function extractAttachmentText(input: {
  name: string
  bytes: Uint8Array
}): AttachmentTextResult {
  const ext = extensionOf(input.name)
  if (ext === 'docx') return docxText(input.bytes)
  if (ext === 'pdf') return pdfAttachment(input.bytes)
  if (TEXT_EXTENSIONS.has(ext)) return plainText(input.bytes)
  return { ok: false, reason: 'unsupported' }
}
