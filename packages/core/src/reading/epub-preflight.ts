/**
 * What an EPUB is, before it is imported (spec 18/25 EPB-001).
 *
 * The import rules already say what is refused — DRM first, then size, then "not an EPUB" — and
 * what a chapter list is: the navigation document's own order and titles, never a guessed order
 * from file names. What was missing is the look before the upload: today a protected book is
 * uploaded, parsed and only then refused, and a book with a broken navigation imports as one
 * untitled chapter with nothing said about it.
 *
 * So this reads the archive without importing it: the mimetype, whether anything is encrypted,
 * whether there is a navigation document at all, the chapters it names, the images that live
 * inside the archive and the ones that would reach out to another server, and the files that would
 * be scripts if anything ran them. It answers in the same shape the accept rules already speak, so
 * the upload sheet can refuse with the reason the reader deserves instead of a generic failure.
 */
import { openBoundedZip, ArchiveLimitError, EPUB_LIMITS } from '../archive-limits'
import { acceptEpub, type AcceptResult } from './epub'
import { chapterNotes, convertChapter, type ConvertedChapter } from './epub-links'

export interface EpubChapterRef {
  title: string
  /** The chapter file the navigation document points at, as written in the book. */
  href: string
}

export interface EpubPreflight {
  /** The same verdict the import applies, from the size and the DRM bit alone. */
  accept: AcceptResult
  /** True when the archive could not be opened at all, which is what "not an EPUB" looks like. */
  unreadable: boolean
  /** True when the archive declares a navigation document (nav or NCX). */
  hasNavigation: boolean
  /** True when the file's own mimetype entry says it is an EPUB. */
  declaredEpub: boolean
  drmProtected: boolean
  /** The chapters the navigation document names, in its own order. */
  chapters: EpubChapterRef[]
  /** Images that live inside the archive, and references that would leave it. */
  images: { inside: number; external: number }
  /** Script files in the archive. They are never run; the count is what the summary reports. */
  scriptFiles: number
  /**
   * What the import's own conversion does to the first chapter, before anything is uploaded.
   *
   * It is the same `convertChapter` the import runs, so the summary cannot promise a footnote the
   * import then drops: a note whose text is in the chapter is counted here, and a marker whose
   * target is missing is counted as a loss rather than disappearing between this screen and the
   * reader's page. Null when no chapter file could be read out of the archive.
   */
  preview: {
    notes: number
    losses: readonly string[]
    hasExternalLink: boolean
  } | null
}

const EMPTY: EpubPreflight = {
  accept: { ok: false, reasonKey: 'l6.epub.notEpub' },
  unreadable: true,
  hasNavigation: false,
  declaredEpub: false,
  drmProtected: false,
  chapters: [],
  images: { inside: 0, external: 0 },
  scriptFiles: 0,
  preview: null,
}

function attr(tag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)
  return match?.[1] ?? null
}

function tags(html: string, name: string): string[] {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((m) => m[0])
}

function text(value: string): string {
  return value
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The chapters a nav document names, in the order it lists them. */
export function chaptersFromNavDocument(nav: string): EpubChapterRef[] {
  const out: EpubChapterRef[] = []
  for (const match of nav.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = attr(match[0], 'href')
    if (href === null || href === '') continue
    // A nav document also links to the cover and to its own landmarks; only a target inside the
    // book is a chapter.
    if (/^[a-z]+:\/\//i.test(href) || href.startsWith('#')) continue
    out.push({ title: text(match[1] as string), href })
  }
  return out
}

/** The chapters an NCX names, in play order. */
export function chaptersFromNcx(ncx: string): EpubChapterRef[] {
  const out: EpubChapterRef[] = []
  for (const match of ncx.matchAll(/<navPoint\b[\s\S]*?<\/navPoint>/gi)) {
    const block = match[0]
    const label = /<text\b[^>]*>([\s\S]*?)<\/text>/i.exec(block)?.[1] ?? ''
    const href = /<content\b[^>]*src\s*=\s*["']([^"']+)["']/i.exec(block)?.[1] ?? ''
    if (href === '') continue
    out.push({ title: text(label), href })
  }
  return out
}

/**
 * The look before the upload. It never throws: an archive that cannot be opened comes back as
 * "not an EPUB" with `unreadable`, because a file the reader picked by mistake is a message, not a
 * crash in the middle of an import.
 */
export function preflightEpub(bytes: Uint8Array, maxBytes?: number): EpubPreflight {
  const sizeAccept = acceptEpub(
    { sizeBytes: bytes.byteLength, drmProtected: false, hasNavigation: false },
    maxBytes,
  )
  if (!sizeAccept.ok) return { ...EMPTY, unreadable: false, accept: sizeAccept }

  let zip: ReturnType<typeof openBoundedZip>
  try {
    zip = openBoundedZip(bytes, EPUB_LIMITS)
  } catch (error) {
    // A file that is not an archive at all, or an archive over a limit: either way it is not a
    // book, and the reader is told that rather than being shown a stack trace.
    void (error instanceof ArchiveLimitError)
    return { ...EMPTY, accept: { ok: false, reasonKey: 'l6.epub.notEpub' } }
  }

  const decoder = new TextDecoder('utf-8')
  const lower = new Map(zip.names.map((name) => [name.toLowerCase(), name]))
  const read = (path: string): string | null => {
    const key = zip.names.includes(path) ? path : lower.get(path.toLowerCase())
    if (key === undefined) return null
    try {
      return decoder.decode(zip.read(key))
    } catch {
      return null
    }
  }

  const mimetype = read('mimetype')?.trim() ?? ''
  const encryption = read('META-INF/encryption.xml')
  const drmProtected = encryption !== null && /<EncryptedData\b/i.test(encryption)

  const container = read('META-INF/container.xml')
  const rootfile = container === null ? null : tags(container, 'rootfile')[0]
  const opfPath =
    (rootfile === null ? null : attr(rootfile, 'full-path')) ??
    zip.names.find((name) => name.toLowerCase().endsWith('.opf')) ??
    null
  const opf = opfPath === null ? null : read(opfPath)

  const verdict = acceptEpub({
    sizeBytes: bytes.byteLength,
    drmProtected,
    hasNavigation: false,
  })
  if (!verdict.ok || opf === null || opfPath === null) {
    return {
      ...EMPTY,
      unreadable: false,
      accept: opf === null ? { ok: false, reasonKey: 'l6.epub.notEpub' } : verdict,
      declaredEpub: mimetype === 'application/epub+zip',
      drmProtected,
    }
  }

  // The manifest names the navigation document and the images; the nav's own order is the book's.
  const manifest = [...opf.matchAll(/<item\b[^>]*>/gi)].map((m) => m[0])
  const navItem = manifest.find((item) => (attr(item, 'properties') ?? '').includes('nav'))
  const ncxItem = manifest.find(
    (item) => (attr(item, 'media-type') ?? '').toLowerCase() === 'application/x-dtbncx+xml',
  )
  const base = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : ''
  const resolve = (href: string) => (href.startsWith('/') ? href.slice(1) : base + href)

  const navHref = navItem === undefined ? null : attr(navItem, 'href')
  const nav = navHref === null ? null : read(resolve(navHref))
  const ncxHref = ncxItem === undefined ? null : attr(ncxItem, 'href')
  const ncx = ncxHref === null ? null : read(resolve(ncxHref))
  const chapters =
    nav !== null ? chaptersFromNavDocument(nav) : ncx !== null ? chaptersFromNcx(ncx) : []

  const imageItems = manifest.filter((item) =>
    (attr(item, 'media-type') ?? '').toLowerCase().startsWith('image/'),
  )
  let external = 0
  for (const item of manifest) {
    const type = (attr(item, 'media-type') ?? '').toLowerCase()
    if (type !== 'application/xhtml+xml' && type !== 'text/html') continue
    const href = attr(item, 'href')
    const html = href === null ? null : read(resolve(href))
    if (html === null) continue
    for (const img of tags(html, 'img')) {
      const src = attr(img, 'src') ?? ''
      if (/^[a-z]+:\/\//i.test(src) || src.startsWith('//')) external += 1
    }
  }

  const scriptFiles = zip.names.filter((name) => /\.(m?js|jsx|ts|tsx)$/i.test(name)).length

  // The conversion the import will run, on the chapter the reader opens on: the first one the book's
  // own navigation names, never whichever file the manifest happens to list first (that is usually
  // the navigation document itself, which has no notes and no prose).
  const openingHref = chapters[0]?.href ?? null
  const openingHtml =
    openingHref === null ? null : read(resolve(openingHref.split('#')[0] ?? openingHref))
  const converted: ConvertedChapter | null =
    openingHtml === null ? null : convertChapter(openingHtml)
  const preview =
    converted === null
      ? null
      : {
          notes: chapterNotes(converted.markdown).length,
          losses: converted.losses,
          hasExternalLink: converted.hasExternalLink,
        }

  return {
    accept: verdict,
    unreadable: false,
    hasNavigation: chapters.length > 0 || nav !== null || ncx !== null,
    declaredEpub: mimetype === 'application/epub+zip',
    drmProtected,
    chapters,
    images: { inside: imageItems.length, external },
    scriptFiles,
    preview,
  }
}
