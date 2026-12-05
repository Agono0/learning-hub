/**
 * Runtime-neutral multi-format reading ingestion & SQ3R helpers.
 *
 * Pure TypeScript + `fflate` (zero `node:*`, `fs`, or DOM `DOMParser` imports),
 * so identical extraction runs inside Node API routes, Web Workers (Windows /
 * Android Tauri OPFS), CLI, and MCP.
 *
 * Formats supported:
 * 1. EPUB (`.epub` ZIP container → `META-INF/container.xml` → OPF `<manifest>`
 *    & `<spine>` → ordered XHTML chapters → clean Markdown).
 * 2. Web HTML articles (`<article>` / `<main>` / `<body>` content extraction,
 *    stripping scripts, styles, nav, footer, aside).
 * 3. YouTube watch pages & `timedtext` XML / `json3` caption tracks.
 * 4. SQ3R Survey heading / section landmark extraction (Robinson 1946,
 *    *Effective Study*).
 */
import {
  allElements,
  allOpeningTags,
  assertHtmlWithinLimit,
  firstElement,
  replaceComments,
  replaceElements,
  replaceTags,
} from './html-scan'
import { ArchiveLimitError, EPUB_LIMITS, openBoundedZip } from './archive-limits'
import type { BookSection } from './reading/book-structure'
import {
  assignNavEntries,
  navSectionsFor,
  parseNavDocument,
  parseNcxDocument,
  type EpubNavEntry,
} from './reading/epub-nav'
import { convertFragment, type ConvertResult } from './convert/fidelity'
import { htmlPreText, parseHtmlTable, preToFence, tableToMarkdown } from './capture/tables'
import {
  MAX_IMAGE_BYTES,
  MAX_PAGES,
  MAX_TOTAL_BYTES,
  decodeHref,
  MIN_CHAPTER_CHARS,
  detectLayout,
  imageOnlyNotice,
  parseProgression,
} from './reading/epub-fixed'

export interface EpubChapter {
  id: string
  title: string
  content: string
  /**
   * The sections as the book's own navigation document states them (`reading/epub-nav`). Omitted when the book has
   * no navigation document or the navigation nests nothing inside this chapter: the reader then reads the sections
   * out of `content`, which is what a book without a nav has always done.
   */
  sections?: BookSection[]
  /**
   * The depth the book's navigation nests this chapter at (0 top level, 1-2 under parts). Omitted when there is no
   * navigation document: the depth then comes from the chapter's own opening heading, as it always has.
   */
  depth?: 0 | 1 | 2
}

/**
 * One page of a fixed-layout book: the image a person sees, its bytes, and whatever text the page file carried.
 * `bytes` is kept as the archive holds it; the bound in `planPages` is checked on the way out, before anything stores it.
 */
export interface EpubPageImage {
  /** Path inside the archive, resolved against the OPF directory. */
  href: string
  mediaType: string
  bytes: Uint8Array
  byteLength: number
  alt: string | null
  textLayer: string | null
}

/** A page plan that was refused says which bound it hit and which page hit it. Nothing is kept when it is refused. */
export type EpubPages =
  | { ok: true; images: EpubPageImage[]; noticeKey: string | null }
  | {
      ok: false
      reasonKey: 'l6.epub.pagesOverLimit' | 'l6.epub.imageTooBig' | 'l6.epub.totalTooBig'
      href: string | null
    }

export interface EpubExtractResult {
  title: string
  author: string | null
  content: string
  chapters: EpubChapter[]
  /** `fixed` means the book is finished pages, shown whole; `reflow` means its text is what the reader lays out. */
  layout: 'reflow' | 'fixed'
  /** Page images for a fixed-layout book, already checked against the bound. Empty for a reflowable one. */
  pages: EpubPages
  /** Reflowable sections shorter than the minimum, dropped from the import. Counted so the summary can say so. */
  skippedSections: number
  /** The spine's `page-progression-direction`, when the book declares one. Decides the spread order of a book with no text. */
  progression: 'rtl' | 'ltr' | null
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '\u2014',
  ndash: '\u2013',
  hellip: '\u2026',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  copy: '\u00a9',
  reg: '\u00ae',
  trade: '\u2122',
  deg: '\u00b0',
  plusmn: '\u00b1',
  times: '\u00d7',
  divide: '\u00f7',
  laquo: '\u00ab',
  raquo: '\u00bb',
  bull: '\u2022',
  dagger: '\u2020',
  sect: '\u00a7',
  para: '\u00b6',
  euro: '\u20ac',
  pound: '\u00a3',
  yen: '\u00a5',
  cent: '\u00a2',
  frac12: '\u00bd',
  frac14: '\u00bc',
  frac34: '\u00be',
  sup2: '\u00b2',
  sup3: '\u00b3',
  micro: '\u00b5',
  middot: '\u00b7',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  shy: '',
  zwj: '',
  zwnj: '',
  acute: '\u00b4',
  uml: '\u00a8',
  cedil: '\u00b8',
  iexcl: '\u00a1',
  iquest: '\u00bf',
  aacute: '\u00e1',
  eacute: '\u00e9',
  iacute: '\u00ed',
  oacute: '\u00f3',
  uacute: '\u00fa',
  agrave: '\u00e0',
  egrave: '\u00e8',
  igrave: '\u00ec',
  ograve: '\u00f2',
  ugrave: '\u00f9',
  acirc: '\u00e2',
  ecirc: '\u00ea',
  icirc: '\u00ee',
  ocirc: '\u00f4',
  ucirc: '\u00fb',
  auml: '\u00e4',
  euml: '\u00eb',
  iuml: '\u00ef',
  ouml: '\u00f6',
  uuml: '\u00fc',
  atilde: '\u00e3',
  ntilde: '\u00f1',
  otilde: '\u00f5',
  ccedil: '\u00e7',
  aring: '\u00e5',
  oslash: '\u00f8',
  aelig: '\u00e6',
  szlig: '\u00df',
  Aacute: '\u00c1',
  Eacute: '\u00c9',
  Iacute: '\u00cd',
  Oacute: '\u00d3',
  Uacute: '\u00da',
  Agrave: '\u00c0',
  Egrave: '\u00c8',
  Auml: '\u00c4',
  Ouml: '\u00d6',
  Uuml: '\u00dc',
  Ntilde: '\u00d1',
  Ccedil: '\u00c7',
}

/**
 * YTV-001 rule 5: a code point is only turned into a character when it is a
 * character. An oversize numeric entity used to reach `String.fromCodePoint`
 * and throw, which failed the whole extraction over one bad entity in a page or
 * a caption; a lone surrogate came back as a character that later broke UTF-8.
 * Anything outside the range is left as written.
 */
function codePointOrNull(code: number): string | null {
  if (!Number.isFinite(code) || !Number.isInteger(code)) return null
  if (code < 1 || code > 0x10ffff) return null
  if (code >= 0xd800 && code <= 0xdfff) return null
  const isControl = code < 0x20 || (code >= 0x7f && code <= 0x9f)
  if (isControl && code !== 0x09 && code !== 0x0a && code !== 0x0d) return null
  return String.fromCodePoint(code)
}

function decodeOnce(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      return codePointOrNull(Number.parseInt(entity.slice(2), 16)) ?? full
    }
    if (entity.startsWith('#')) {
      return codePointOrNull(Number.parseInt(entity.slice(1), 10)) ?? full
    }
    // Exact spelling first (HTML entity names are case sensitive, `&Eacute;` is not
    // `&eacute;`), then the lower case fallback the old table relied on.
    return NAMED_ENTITIES[entity] ?? NAMED_ENTITIES[entity.toLowerCase()] ?? full
  })
}

/** Decode standard XML/HTML named and numeric character entities, once. */
export function decodeHtmlEntities(input: string): string {
  return decodeOnce(input)
}

/**
 * YTV-001 rule 7: caption services often encode twice, so a caption payload is
 * decoded twice at most. A second pass runs only when the first left something
 * that still looks like an entity, and a third pass never runs, so a text that
 * literally contains `&amp;lt;` does not keep unravelling.
 */
export function decodeCaptionEntities(input: string): string {
  const once = decodeOnce(input)
  if (!/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/.test(once)) return once
  return decodeOnce(once)
}

function getAttr(tagAttrs: string, attrName: string): string | null {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i')
  const m = re.exec(tagAttrs)
  return m ? decodeHtmlEntities(m[1] ?? m[2] ?? '') : null
}

function stripNonContentBlocks(html: string): string {
  return replaceElements(
    replaceComments(html, ' '),
    ['script', 'style', 'noscript', 'svg', 'canvas', 'iframe', 'template'],
    () => ' ',
  )
}

/** Convert an HTML/XHTML fragment into clean, readable Markdown paragraphs and headings. */
export function htmlFragmentToMarkdown(html: string): string {
  let s = stripNonContentBlocks(html)

  // Structure first (TXD-002): a table and a code block are lifted out whole
  // and put back after whitespace normalization, so their text survives it.
  // Without this the `<pre>` went through the inline `<code>` rule (a stray
  // backtick pair) and then lost its indentation to the collapse below.
  const held: string[] = []
  const hold = (markdown: string): string => `\u0001${held.push(markdown) - 1}\u0001`
  s = s.replace(
    /<table\b[\s\S]*?<\/table>/gi,
    (block) => `\n\n${hold(tableToMarkdown(parseHtmlTable(block)))}\n\n`,
  )
  s = s.replace(/<pre\b[\s\S]*?<\/pre>/gi, (block) => {
    const { text, language } = htmlPreText(block)
    return `\n\n${hold(preToFence(text, language))}\n\n`
  })

  // Convert headings <h1>..<h4>
  s = replaceElements(s, ['h1'], (_n, inner) => `\n\n# ${inner}\n\n`)
  s = replaceElements(s, ['h2'], (_n, inner) => `\n\n## ${inner}\n\n`)
  s = replaceElements(s, ['h3'], (_n, inner) => `\n\n### ${inner}\n\n`)
  s = replaceElements(s, ['h4'], (_n, inner) => `\n\n#### ${inner}\n\n`)

  // Convert code/pre, blockquotes, lists, line breaks, and block boundaries
  s = replaceElements(s, ['code'], (_n, inner) => `\`${inner}\``)
  s = replaceElements(s, ['blockquote'], (_n, inner) => `\n\n> ${inner}\n\n`)
  s = replaceElements(s, ['li'], (_n, inner) => `\n- ${inner}`)
  s = s.replace(/<br\s*\/?>/gi, '\n')
  s = s.replace(/<\/(p|div|section|article|tr|ul|ol|table)>/gi, '\n\n')

  // Strip remaining tags
  s = replaceTags(s, '')
  s = decodeHtmlEntities(s)

  // Normalize horizontal whitespace & collapse excessive blank lines
  const normalized = s
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  // Put the held tables and code blocks back exactly as they were built.
  return normalized
    .replace(
      /\u0001(\d+)\u0001/g,
      (_match, index: string) => `\n\n${held[Number(index)] ?? ''}\n\n`,
    )
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function normalizeZipPath(baseDir: string, relativeHref: string): string {
  const cleanHref = (relativeHref.split('#')[0] ?? '').split('?')[0] ?? ''
  const combined = baseDir ? `${baseDir}/${cleanHref}` : cleanHref
  const parts = combined.split('/')
  const resolved: string[] = []
  for (const part of parts) {
    if (!part || part === '.') continue
    if (part === '..') resolved.pop()
    else resolved.push(part)
  }
  return resolved.join('/')
}

/** The media type of a page image, from its extension when the manifest does not name one. */
function imageMediaType(path: string): string {
  const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase()
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'png':
      return 'image/png'
    case 'gif':
      return 'image/gif'
    case 'webp':
      return 'image/webp'
    case 'svg':
      return 'image/svg+xml'
    case 'avif':
      return 'image/avif'
    default:
      return 'application/octet-stream'
  }
}

/** The OPF says `pre-paginated` in a `<meta property="rendition:layout">` element when the book is pages. */
function opfRenditionLayout(opfXml: string): string | null {
  const match =
    /<meta\b[^>]*\bproperty\s*=\s*["']rendition:layout["'][^>]*>([\s\S]*?)<\/meta>/i.exec(opfXml)
  if (!match) return null
  const value = replaceTags(match[1], '').trim()
  return value === '' ? null : value
}

/** The spine's declared page order, `rtl` or `ltr`; anything else, including `default`, is no declaration. */
function spineProgression(opfXml: string): 'rtl' | 'ltr' | null {
  const spine = allOpeningTags(opfXml, 'spine')[0]
  return spine === undefined ? null : parseProgression(getAttr(spine, 'page-progression-direction'))
}

/** A page document that declares a viewport is drawn at that size, which is what makes it a page rather than prose. */
function htmlViewport(html: string): string | null {
  for (const attrs of allOpeningTags(html, 'meta')) {
    if ((getAttr(attrs, 'name') ?? '').toLowerCase() !== 'viewport') continue
    const content = getAttr(attrs, 'content')
    if (content) return content
  }
  return null
}

/** The image a page document shows: an `<img src>` or an SVG `<image xlink:href>`. */
function pageImageHref(html: string): string | null {
  const img = allOpeningTags(html, 'img')[0]
  if (img !== undefined) {
    const src = getAttr(img, 'src')
    if (src) return src
  }
  const image = allOpeningTags(html, 'image')[0]
  if (image !== undefined) {
    const href = getAttr(image, 'xlink:href') ?? getAttr(image, 'href')
    if (href) return href
  }
  return null
}

/**
 * Extract structured Markdown text and chapter metadata from an `.epub` byte buffer.
 */
export function extractEpubBytes(
  bytes: Uint8Array,
  limits: { maxPages?: number; maxImageBytes?: number; maxTotalBytes?: number } = {},
): EpubExtractResult {
  const maxPages = limits.maxPages ?? MAX_PAGES
  const maxImageBytes = limits.maxImageBytes ?? MAX_IMAGE_BYTES
  const maxTotalBytes = limits.maxTotalBytes ?? MAX_TOTAL_BYTES
  let zip: ReturnType<typeof openBoundedZip>
  try {
    zip = openBoundedZip(bytes, EPUB_LIMITS)
  } catch (err) {
    if (err instanceof ArchiveLimitError) {
      throw new Error(
        err.code === 'not-zip'
          ? 'Invalid EPUB file — could not unpack ZIP archive'
          : `Invalid EPUB file — ${err.message}`,
      )
    }
    throw new Error('Invalid EPUB file — could not unpack ZIP archive')
  }

  const decoder = new TextDecoder('utf-8')
  // Names only; entries are inflated lazily, one at a time, and only if the parser reads
  // them (container.xml, the OPF, the navigation document, and spine/manifest chapters).
  // Images, fonts and CSS are never inflated.
  const fileMap = new Map<string, string>()
  const lowerMap = new Map<string, string>()
  for (const k of zip.names) {
    if (k.endsWith('/')) continue
    fileMap.set(k, k)
    lowerMap.set(k.toLowerCase(), k)
  }

  const readEntry = (path: string): string | null => {
    const key = fileMap.get(path) ?? lowerMap.get(path.toLowerCase())
    if (!key) return null
    let data: Uint8Array
    try {
      data = zip.read(key)
    } catch (err) {
      if (err instanceof ArchiveLimitError) throw new Error(`Invalid EPUB file — ${err.message}`)
      throw err
    }
    try {
      return decoder.decode(data)
    } catch {
      return null
    }
  }

  // 1. Locate OPF package document via META-INF/container.xml (or fallback scan)
  let opfPath: string | null = null
  const containerXml = readEntry('META-INF/container.xml')
  if (containerXml) {
    const rootAttrs = allOpeningTags(containerXml, 'rootfile')[0]
    if (rootAttrs !== undefined) {
      opfPath = getAttr(rootAttrs, 'full-path')
    }
  }
  if (!opfPath) {
    opfPath = [...fileMap.keys()].find((k) => k.toLowerCase().endsWith('.opf')) ?? null
  }
  if (!opfPath) {
    throw new Error('Invalid EPUB file — missing OPF package manifest')
  }

  const opfXml = readEntry(opfPath)
  if (!opfXml) {
    throw new Error(`Invalid EPUB file — could not read "${opfPath}"`)
  }

  const lastSlash = opfPath.lastIndexOf('/')
  const opfDir = lastSlash >= 0 ? opfPath.slice(0, lastSlash) : ''

  // 2. Metadata: dc:title & dc:creator
  const titleMatch = firstElement(opfXml, ['dc:title', 'title'])
  const creatorMatch = firstElement(opfXml, ['dc:creator', 'creator'])
  const bookTitle = titleMatch
    ? decodeHtmlEntities(replaceTags(titleMatch.inner, '').trim()) || 'Imported Book'
    : 'Imported Book'
  const author = creatorMatch
    ? decodeHtmlEntities(replaceTags(creatorMatch.inner, '').trim()) || null
    : null

  // 3. Manifest items (id -> { href, mediaType })
  const manifest = new Map<string, { href: string; mediaType: string }>()
  for (const attrs of allOpeningTags(opfXml, 'item')) {
    const id = getAttr(attrs, 'id')
    const href = getAttr(attrs, 'href')
    const mediaType = getAttr(attrs, 'media-type') ?? ''
    if (id && href) {
      manifest.set(id, { href: decodeHref(href), mediaType })
    }
  }

  // The navigation documents (18/25 EPB-002): the EPUB 3 nav (a manifest item whose `properties` carry `nav`) and
  // the EPUB 2 NCX (media-type `application/x-dtbncx+xml`). Both are read later, once the spine's chapters exist.
  let navItemHref: string | null = null
  let ncxItemHref: string | null = null
  for (const attrs of allOpeningTags(opfXml, 'item')) {
    const href = getAttr(attrs, 'href')
    if (!href) continue
    if (navItemHref === null && (getAttr(attrs, 'properties') ?? '').split(/\s+/).includes('nav')) {
      navItemHref = decodeHref(href)
    }
    if (
      ncxItemHref === null &&
      (getAttr(attrs, 'media-type') ?? '').toLowerCase() === 'application/x-dtbncx+xml'
    ) {
      ncxItemHref = decodeHref(href)
    }
  }

  // 4. Spine reading order (<itemref idref="..."/>)
  const spineIds: string[] = []
  for (const attrs of allOpeningTags(opfXml, 'itemref')) {
    const linear = getAttr(attrs, 'linear')
    if (linear && linear.toLowerCase() === 'no') continue
    const idref = getAttr(attrs, 'idref')
    if (idref) spineIds.push(idref)
  }

  // Fallback if spine was empty: take all HTML/XHTML manifest items
  const orderedItems =
    spineIds.length > 0
      ? spineIds.map((id) => ({ id, item: manifest.get(id) })).filter((x) => Boolean(x.item))
      : [...manifest.entries()]
          .filter(([, it]) => /html|xml/i.test(it.mediaType) && !/ncx|nav/i.test(it.href))
          .map(([id, item]) => ({ id, item }))

  // 5. Layout. A pre-paginated book is finished pages, not chapters (18/25 EPB-004). The OPF says so when it says so;
  // a spine document that declares a viewport says so when it does not.
  const firstItem = orderedItems[0]?.item ?? null
  const firstHtml =
    firstItem && /html|xml/i.test(firstItem.mediaType)
      ? readEntry(normalizeZipPath(opfDir, firstItem.href))
      : null
  const layout = detectLayout({
    renditionLayout: opfRenditionLayout(opfXml),
    viewport: firstHtml ? htmlViewport(firstHtml) : null,
    spineIsImages:
      orderedItems.length > 0 &&
      orderedItems.every(({ item }) => item?.mediaType.toLowerCase().startsWith('image/') ?? false),
  })

  const readBytes = (path: string): Uint8Array => {
    const key = fileMap.get(path) ?? lowerMap.get(path.toLowerCase())
    if (!key) throw new Error(`Invalid EPUB file — page "${path}" listed in the OPF is missing`)
    try {
      return zip.read(key)
    } catch (err) {
      if (err instanceof ArchiveLimitError) throw new Error(`Invalid EPUB file — ${err.message}`)
      throw err
    }
  }

  // 6. Pages. The bound is checked as each page is read, not after the whole book is in memory: a limit that is only
  // checked afterwards is not a limit. The three constants are the ones planPages enforces, so there is one set of
  // numbers, and the test pins both paths to the same answer.
  const planPages = (): EpubPages => {
    if (orderedItems.length > maxPages)
      return { ok: false, reasonKey: 'l6.epub.pagesOverLimit', href: null }
    const images: EpubPageImage[] = []
    let total = 0
    for (const { item } of orderedItems) {
      if (!item) continue
      const pagePath = normalizeZipPath(opfDir, item.href)
      let imagePath = pagePath
      let mediaType = item.mediaType
      let alt: string | null = null
      let textLayer: string | null = null

      if (item.mediaType.toLowerCase().startsWith('image/')) {
        // The spine item is the page image itself.
        alt = item.href
      } else {
        const html = readEntry(pagePath)
        if (html === null) {
          throw new Error(`Invalid EPUB file — chapter "${item.href}" listed in the OPF is missing`)
        }
        assertHtmlWithinLimit(html, 'chapter')
        const src = pageImageHref(html)
        // A page document with no image is prose, not a page; the reflowable path keeps it.
        if (!src) continue
        const slash = pagePath.lastIndexOf('/')
        imagePath = normalizeZipPath(slash >= 0 ? pagePath.slice(0, slash) : '', src)
        mediaType = imageMediaType(imagePath)
        const img = allOpeningTags(html, 'img')[0]
        alt = img !== undefined ? (getAttr(img, 'alt') ?? null) : null
        const body = firstElement(html, ['body'])
        const text = htmlFragmentToMarkdown(body ? body.inner : html).trim()
        textLayer = text.length > 0 ? text : null
      }

      const pageBytes = readBytes(imagePath)
      if (pageBytes.byteLength > maxImageBytes) {
        return { ok: false, reasonKey: 'l6.epub.imageTooBig', href: imagePath }
      }
      total += pageBytes.byteLength
      if (total > maxTotalBytes) {
        return { ok: false, reasonKey: 'l6.epub.totalTooBig', href: imagePath }
      }
      images.push({
        href: imagePath,
        mediaType,
        bytes: pageBytes,
        byteLength: pageBytes.byteLength,
        alt,
        textLayer,
      })
    }
    // A book of pictures with no text anywhere says so, instead of opening as if reading would find something.
    return {
      ok: true,
      images,
      noticeKey: imageOnlyNotice(images.some((image) => image.textLayer !== null)),
    }
  }

  const pages: EpubPages =
    layout === 'fixed' ? planPages() : { ok: true, images: [], noticeKey: null }

  const chapters: EpubChapter[] = []
  // Where each kept chapter's document lives in the archive, so the navigation tree can point at it.
  const chapterPaths = new Map<string, string>()
  let skippedSections = 0
  for (const { id, item } of layout === 'reflow' ? orderedItems : []) {
    if (!item) continue
    const resolvedPath = normalizeZipPath(opfDir, item.href)
    const rawChapter = readEntry(resolvedPath)
    if (rawChapter === null) {
      // A chapter the OPF lists but the archive lacks is refused, not silently dropped.
      throw new Error(`Invalid EPUB file — chapter "${item.href}" listed in the OPF is missing`)
    }

    assertHtmlWithinLimit(rawChapter, 'chapter')
    const bodyMatch = firstElement(rawChapter, ['body'])
    const bodyHtml = bodyMatch ? bodyMatch.inner : rawChapter
    const md = htmlFragmentToMarkdown(bodyHtml)
    if (md.length < MIN_CHAPTER_CHARS) {
      skippedSections += 1
      continue
    }

    const chHeadingMatch = /^#{1,3}\s+(.+)$/m.exec(md)
    const htmlTitleMatch = firstElement(rawChapter, ['title'])
    const chTitle =
      chHeadingMatch?.[1]?.trim() ||
      (htmlTitleMatch ? decodeHtmlEntities(htmlTitleMatch.inner.trim()) : '') ||
      `Section ${chapters.length + 1}`

    chapters.push({ id, title: chTitle, content: md })
    chapterPaths.set(resolvedPath, id)
  }

  // 7. The book's own navigation tree. The spine says which documents play and in what order; the navigation says
  // how they nest (parts over chapters, chapters over sections) and what the book calls them, which a headingless
  // page cannot. The nav answers first; the NCX answers when there is no nav or the nav has no usable toc.
  if (layout === 'reflow' && chapters.length > 0) {
    let navEntries: EpubNavEntry[] = []
    let navDir = ''
    const candidates: { href: string; parse: (markup: string) => EpubNavEntry[] }[] = []
    if (navItemHref !== null) candidates.push({ href: navItemHref, parse: parseNavDocument })
    if (ncxItemHref !== null) candidates.push({ href: ncxItemHref, parse: parseNcxDocument })
    for (const candidate of candidates) {
      const path = normalizeZipPath(opfDir, candidate.href)
      const markup = readEntry(path)
      if (markup === null) continue
      const entries = candidate.parse(markup)
      if (entries.length === 0) continue
      navEntries = entries
      const slash = path.lastIndexOf('/')
      navDir = slash >= 0 ? path.slice(0, slash) : ''
      break
    }
    if (navEntries.length > 0) {
      const assignment = assignNavEntries(navEntries, (href) => {
        const clean = (href.split('#')[0] ?? '').split('?')[0] ?? ''
        if (clean === '') return null
        return chapterPaths.get(normalizeZipPath(navDir, decodeHref(clean))) ?? null
      })
      for (let index = 0; index < chapters.length; index++) {
        const chapter = chapters[index]!
        const mark = assignment.chapters.get(chapter.id)
        const marks = assignment.sections.get(chapter.id)
        if (!mark && (!marks || marks.length === 0)) continue
        chapters[index] = {
          ...chapter,
          title: mark && mark.label !== '' ? mark.label : chapter.title,
          ...(mark ? { depth: mark.depth } : {}),
          ...(marks && marks.length > 0
            ? { sections: navSectionsFor(chapter.content, marks) }
            : {}),
        }
      }
    }
  }

  const hasPages = layout === 'fixed' && pages.ok && pages.images.length > 0
  // A refused page plan is not an unreadable book: it says which bound it hit, and that answer belongs to the caller.
  const planRefused = !pages.ok
  if (chapters.length === 0 && !hasPages && !planRefused) {
    throw new Error('EPUB contains no readable text chapters (DRM-protected or image-only)')
  }

  // A fixed-layout book's text is its pages' text layers, kept so search and listening still have something to work on.
  const combined =
    chapters.length > 0
      ? chapters.map((c) => c.content).join('\n\n')
      : (pages.ok ? pages.images : [])
          .map((page) => page.textLayer ?? '')
          .filter((text) => text.length > 0)
          .join('\n\n')

  return {
    title: bookTitle,
    author,
    content: combined,
    chapters,
    layout,
    pages,
    skippedSections,
    progression: spineProgression(opfXml),
  }
}

export interface ArticleRegion {
  title: string
  /** The chosen region's HTML, before any conversion. */
  region: string
}

/**
 * The region an article's body is taken from, and its title (CNV-001, spec 17.09).
 *
 * Kept separate from the conversion so the same region can be turned into text by either
 * converter: the legacy `htmlFragmentToMarkdown` (`extractArticleFromHtml`, still what the reading
 * ingest route stores) or the fidelity converter (`extractArticleFragment`), which also returns the
 * loss list the capture row keeps. Choosing the region is the same decision either way.
 */
export function selectArticleRegion(html: string, fallbackUrl?: string): ArticleRegion {
  assertHtmlWithinLimit(html, 'article')
  const cleaned = stripNonContentBlocks(html)

  // Title priority: og:title -> <title> -> first <h1> -> hostname
  let title = ''
  for (const attrs of allOpeningTags(cleaned, 'meta')) {
    if (getAttr(attrs, 'property')?.toLowerCase() !== 'og:title') continue
    const content = getAttr(attrs, 'content')
    if (content) {
      title = decodeHtmlEntities(content.trim())
      break
    }
  }
  if (!title) {
    const titleTag = firstElement(cleaned, ['title'])
    if (titleTag?.inner) title = decodeHtmlEntities(titleTag.inner.replace(/\s+/g, ' ').trim())
  }

  // Strip site chrome (<nav>, <header>, <footer>, <aside>, <form>) before choosing main region
  const chromeFree = replaceElements(
    cleaned,
    ['nav', 'footer', 'aside', 'form', 'menu', 'dialog'],
    () => ' ',
  )

  const articleMatch = firstElement(chromeFree, ['article'])
  const mainMatch = firstElement(chromeFree, ['main'])
  const bodyMatch = firstElement(chromeFree, ['body'])

  let candidateMd = ''
  let candidateRegion = ''
  for (const region of [articleMatch?.inner, mainMatch?.inner, bodyMatch?.inner, chromeFree]) {
    if (!region) continue
    const md = htmlFragmentToMarkdown(region)
    if (md.length >= 200) {
      candidateMd = md
      candidateRegion = region
      break
    }
    if (md.length > candidateMd.length) {
      candidateMd = md
      candidateRegion = region
    }
  }

  if (!title) {
    const h1 = /^#\s+(.+)$/m.exec(candidateMd)
    if (h1?.[1]) title = h1[1].trim()
  }
  if (!title && fallbackUrl) {
    try {
      title = new URL(fallbackUrl).hostname
    } catch {
      title = 'Web Article'
    }
  }

  return { title: title || 'Web Article', region: candidateRegion }
}

/**
 * Extract the main readable article title and Markdown body from a web page's HTML, through the
 * legacy converter. Unchanged in behaviour: the fidelity converter and its loss list are
 * `extractArticleFragment` below.
 */
export function extractArticleFromHtml(
  html: string,
  fallbackUrl?: string,
): { title: string; content: string } {
  const { title, region } = selectArticleRegion(html, fallbackUrl)
  return { title, content: htmlFragmentToMarkdown(region).trim() }
}

/**
 * CNV-001: the same article, converted by the fidelity converter, so a capture keeps the loss list
 * and the state beside its text instead of losing them at the tag strip.
 */
export function extractArticleFragment(
  html: string,
  fallbackUrl?: string,
): { title: string; conversion: ConvertResult } {
  const { title, region } = selectArticleRegion(html, fallbackUrl)
  return { title, conversion: convertFragment(region, { base: fallbackUrl ?? null }) }
}

/** Parse a YouTube URL or 11-character ID into its canonical video ID. */
const VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/
/**
 * Caption cues are grouped into sections of this length, so a transcript reads as paragraphs and
 * SQ3R Survey has headings to work with. The ingest hint's "{minutes}-minute sections" names it.
 */
export const YOUTUBE_SECTION_SECONDS = 60
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])

export type YoutubeProblem = 'invalid' | 'playlist' | 'channel' | null

export interface YoutubeSource {
  videoId: string | null
  /** YTV-002 rule 10: where the reader should open, from `t=` or `start=`. */
  startSeconds: number
  problem: YoutubeProblem
}

/** YTV-002 rule 6: an 11 letter word is not an id, so a bare id needs a digit or a symbol. */
function looksLikeBareId(text: string): boolean {
  if (!VIDEO_ID.test(text)) return false
  if (/\s/.test(text)) return false
  return /[0-9A-Z_-]/.test(text)
}

function startFromSearch(params: URLSearchParams): number {
  const raw = (params.get('t') ?? params.get('start') ?? '').trim()
  // YouTube writes `t=90`, `t=90s` and `t=1m30s`; a plain number is seconds.
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(raw)
  if (!match || raw === '') {
    const plain = Number(raw)
    return Number.isFinite(plain) && plain > 0 ? Math.floor(plain) : 0
  }
  const seconds = Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0)
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 0
}

/**
 * What a pasted address is (YTV-002). The old check accepted any 11 character
 * word as an id and any host ending in `youtube.com`, so `programming` was taken
 * as a video and failed later at the watch page with an error that named
 * nothing. The problems are named instead, and a missing scheme is retried once.
 */
export function parseYoutubeSource(urlOrId: string): YoutubeSource {
  const trimmed = urlOrId.trim()
  if (trimmed === '') return { videoId: null, startSeconds: 0, problem: 'invalid' }
  if (looksLikeBareId(trimmed)) return { videoId: trimmed, startSeconds: 0, problem: null }
  if (VIDEO_ID.test(trimmed)) return { videoId: null, startSeconds: 0, problem: 'invalid' }

  const candidates = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? [trimmed]
    : [trimmed, `https://${trimmed}`]

  for (const candidate of candidates) {
    let url: URL
    try {
      url = new URL(candidate)
    } catch {
      continue
    }
    const host = url.hostname.toLowerCase()
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0] ?? ''
      return VIDEO_ID.test(id)
        ? { videoId: id, startSeconds: startFromSearch(url.searchParams), problem: null }
        : { videoId: null, startSeconds: 0, problem: 'invalid' }
    }
    if (!YOUTUBE_HOSTS.has(host)) continue
    const parts = url.pathname.split('/').filter(Boolean)
    if (parts[0] === 'playlist') return { videoId: null, startSeconds: 0, problem: 'playlist' }
    if (parts[0] === 'channel' || parts[0] === 'user' || parts[0]?.startsWith('@')) {
      return { videoId: null, startSeconds: 0, problem: 'channel' }
    }
    const v = url.searchParams.get('v')
    if (v !== null) {
      return VIDEO_ID.test(v)
        ? { videoId: v, startSeconds: startFromSearch(url.searchParams), problem: null }
        : { videoId: null, startSeconds: 0, problem: 'invalid' }
    }
    if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
      return VIDEO_ID.test(parts[1])
        ? { videoId: parts[1], startSeconds: startFromSearch(url.searchParams), problem: null }
        : { videoId: null, startSeconds: 0, problem: 'invalid' }
    }
    return { videoId: null, startSeconds: 0, problem: 'invalid' }
  }
  return { videoId: null, startSeconds: 0, problem: 'invalid' }
}

export function extractYoutubeVideoId(urlOrId: string): string | null {
  return parseYoutubeSource(urlOrId).videoId
}

/** YTV-003 rule 9: past an hour the heading shows hours, so `[1:02:05]` rather than `[62:05]`. */
function formatTimestamp(sec: number): string {
  const total = Math.max(0, Math.floor(sec))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `[${h}:${mm}:${ss}]` : `[${mm}:${ss}]`
}

/**
 * Extract the video title and preferred `captionTracks` URL from a YouTube watch HTML page.
 */
export interface YoutubeCaptionTrack {
  title: string
  captionUrl: string | null
  /** YTV-003 rule 8: the chosen track's language, so a Spanish transcript is not imported silently. */
  languageCode: string | null
  /** 'manual' or 'auto' (`kind: 'asr'`). */
  kind: 'manual' | 'auto' | null
  /** YTV-003 rule 10: automatic captions carry a warning, so the reader is not told they are exact. */
  autoCaptions: boolean
}

export function extractYoutubeCaptionTrack(watchHtml: string): YoutubeCaptionTrack {
  let title = 'YouTube Video'
  const none: YoutubeCaptionTrack = {
    title,
    captionUrl: null,
    languageCode: null,
    kind: null,
    autoCaptions: false,
  }
  const titleMatch = firstElement(watchHtml, ['title'])
  if (titleMatch?.inner) {
    title = decodeHtmlEntities(titleMatch.inner.replace(/\s*-\s*YouTube\s*$/i, '').trim()) || title
  }

  // Locate `"captionTracks":[...]` inside ytInitialPlayerResponse
  const marker = '"captionTracks":['
  const idx = watchHtml.indexOf(marker)
  if (idx === -1) return { ...none, title }

  const arrayStart = idx + marker.length - 1
  let depth = 0
  let inStr = false
  let escaped = false
  let end = -1
  for (let i = arrayStart; i < Math.min(watchHtml.length, arrayStart + 50_000); i++) {
    const ch = watchHtml[i]!
    if (inStr) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inStr = false
      continue
    }
    if (ch === '"') inStr = true
    else if (ch === '[') depth += 1
    else if (ch === ']') {
      depth -= 1
      if (depth === 0) {
        end = i + 1
        break
      }
    }
  }
  if (end === -1) return { ...none, title }

  try {
    const tracks = JSON.parse(watchHtml.slice(arrayStart, end)) as {
      baseUrl?: string
      languageCode?: string
      kind?: string
    }[]
    if (!Array.isArray(tracks) || tracks.length === 0) return { ...none, title }
    // Prefer manual English -> auto English -> first available track
    const best =
      tracks.find((t) => t.languageCode?.startsWith('en') && t.kind !== 'asr') ??
      tracks.find((t) => t.languageCode?.startsWith('en')) ??
      tracks[0]
    const kind = best?.kind === 'asr' ? 'auto' : 'manual'
    return {
      title,
      captionUrl: best?.baseUrl ?? null,
      languageCode: best?.languageCode ?? null,
      kind: best?.baseUrl ? kind : null,
      autoCaptions: Boolean(best?.baseUrl) && kind === 'auto',
    }
  } catch {
    return { ...none, title }
  }
}

/** Title and caption address alone, for callers that do not read the language. */
export function extractYoutubeCaptionTrackFromHtml(watchHtml: string): {
  title: string
  captionUrl: string | null
} {
  const { title, captionUrl } = extractYoutubeCaptionTrack(watchHtml)
  return { title, captionUrl }
}

/**
 * Parse YouTube `timedtext` XML (`<text start="...">` / `<p t="...">`) or `json3`
 * caption payloads into timestamped Markdown paragraphs (~60s sections).
 */
export function parseYoutubeCaptionPayload(payload: string): string {
  const trimmed = payload.trim()
  if (!trimmed) return ''

  interface Cue {
    sec: number
    text: string
  }
  const cues: Cue[] = []

  if (trimmed.startsWith('{')) {
    try {
      const json = JSON.parse(trimmed) as {
        events?: { tStartMs?: number; segs?: { utf8?: string }[] }[]
      }
      for (const ev of json.events ?? []) {
        const txt = (ev.segs ?? [])
          .map((s) => s.utf8 ?? '')
          .join('')
          .replace(/\s+/g, ' ')
          .trim()
        if (txt) cues.push({ sec: (ev.tStartMs ?? 0) / 1000, text: txt })
      }
    } catch {
      // fall through
    }
  } else {
    for (const el of allElements(trimmed, ['text'])) {
      const start = Number(getAttr(el.attrs, 'start') ?? 0)
      const txt = decodeCaptionEntities(replaceTags(el.inner, ' ')).replace(/\s+/g, ' ').trim()
      if (txt) cues.push({ sec: Number.isFinite(start) ? start : 0, text: txt })
    }
    if (cues.length === 0) {
      for (const el of allElements(trimmed, ['p'])) {
        const tMs = Number(getAttr(el.attrs, 't') ?? 0)
        const txt = decodeCaptionEntities(replaceTags(el.inner, ' ')).replace(/\s+/g, ' ').trim()
        if (txt) cues.push({ sec: Number.isFinite(tMs) ? tMs / 1000 : 0, text: txt })
      }
    }
  }

  if (cues.length === 0) return ''

  // Group cues into readable sections with ## [MM:SS] headings (feeds SQ3R Survey!)
  const sections: string[] = []
  let bucketStart = cues[0]!.sec
  let bucketWords: string[] = []

  const flush = () => {
    if (bucketWords.length === 0) return
    sections.push(`## ${formatTimestamp(bucketStart)}\n\n${bucketWords.join(' ')}`)
    bucketWords = []
  }

  for (const cue of cues) {
    if (bucketWords.length > 0 && cue.sec - bucketStart >= YOUTUBE_SECTION_SECONDS) {
      flush()
      bucketStart = cue.sec
    }
    bucketWords.push(cue.text)
  }
  flush()

  return sections.join('\n\n')
}

/**
 * Extract structural headings or major section landmarks from a reading source
 * for Step 1 (**Survey**) of Robinson's SQ3R method (1946).
 */
export function extractSurveyHeadings(content: string, maxHeadings = 15): string[] {
  const headings: string[] = []
  const seen = new Set<string>()

  const pushUnique = (raw: string) => {
    const clean = raw.replace(/\s+/g, ' ').trim()
    if (clean.length < 3 || clean.length > 140) return
    const key = clean.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    headings.push(clean)
  }

  // 1. Explicit Markdown headings (# .. ####)
  const mdRe = /^(#{1,4})\s+(.+)$/gm
  let m: RegExpExecArray | null
  while ((m = mdRe.exec(content)) !== null) {
    pushUnique(m[2]!)
    if (headings.length >= maxHeadings) return headings
  }
  if (headings.length > 0) return headings

  // 2. Fallback for plain PDFs / pasted prose: short standalone title-like lines or paragraph topic sentences
  const paragraphs = content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && !p.startsWith('#'))

  for (const p of paragraphs) {
    if (!p.includes('\n') && p.length >= 6 && p.length <= 80 && !/[.?!]$/.test(p)) {
      pushUnique(p)
      if (headings.length >= maxHeadings) return headings
    }
  }

  if (headings.length < 3) {
    const step = Math.max(
      1,
      Math.floor(paragraphs.length / Math.min(8, Math.max(1, paragraphs.length))),
    )
    for (let i = 0; i < paragraphs.length && headings.length < maxHeadings; i += step) {
      const firstSentence = (paragraphs[i]!.split(/(?<=[.?!])\s+/)[0] ?? paragraphs[i]!).slice(
        0,
        110,
      )
      pushUnique(firstSentence)
    }
  }

  return headings
}
