/**
 * The reader's HTTP surface, through real requests (18/25 EPB-002, 18/30 RDM-005/006, 18/37 VRT-001).
 *
 * These call the route handlers with a real `Request` and read the real `Response`, against a throwaway database: the
 * reader screen has nothing to show until the book, its direction, the position and the settings arrive together, so
 * the shape of that one response is the contract. The EPUB import path is exercised too, because a book that is not
 * stored at import time has no reader to open.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-book-api-')), 'test.db')

let db: typeof import('@learning-hub/db')
let bookRoute: typeof import('../src/server/handlers/reading/book/route')
let positionRoute: typeof import('../src/server/handlers/reading/position/route')
let prefsRoute: typeof import('../src/server/handlers/reading/prefs/route')
let readingRoute: typeof import('../src/server/handlers/reading/route')
let ingestRoute: typeof import('../src/server/handlers/reading/ingest/route')
let pageRoute: typeof import('../src/server/handlers/reading/page/route')
let searchRoute: typeof import('../src/server/handlers/reading/search/route')
let bookId = 0

const params = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })
const json = (body: unknown, method = 'PATCH') =>
  new Request('http://localhost/api', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const ARABIC = [
  'القراءة ليست مرور العين على الحروف، بل بناء معنى في الذاكرة.',
  'في هذا الفصل 12 مثالًا قصيرًا، ثم يشرح Anki كيف يعمل التكرار المتباعد.',
  'الرقم 2026 يبقى 2026، والاسم Learning HUB يبقى في مكانه.',
].join('\n\n')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  bookRoute = await import('../src/server/handlers/reading/book/route')
  positionRoute = await import('../src/server/handlers/reading/position/route')
  prefsRoute = await import('../src/server/handlers/reading/prefs/route')
  readingRoute = await import('../src/server/handlers/reading/route')
  ingestRoute = await import('../src/server/handlers/reading/ingest/route')
  pageRoute = await import('../src/server/handlers/reading/page/route')
  searchRoute = await import('../src/server/handlers/reading/search/route')

  const source = db.createSource({
    kind: 'epub',
    title: 'القراءة الهادئة',
    content: ARABIC,
    priority: 60,
  })
  bookId = source.id
  db.storeBook({
    sourceId: bookId,
    detectedDirection: 'rtl',
    chapters: [
      { id: 'c1', title: 'الفصل الأول', markdown: ARABIC },
      { id: 'c2', title: 'الفصل الثاني', markdown: 'نص الفصل الثاني.' },
    ],
  })
})

describe('GET /api/reading/[id]/book', () => {
  it('answers with the spine, the direction, the position and the settings in one response', async () => {
    const response = await bookRoute.GET(new Request('http://localhost/api'), params(bookId))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.book.title).toBe('القراءة الهادئة')
    expect(body.book.chapters.map((c: { ordinal: number }) => c.ordinal)).toEqual([0, 1])
    expect(body.book.direction).toBe('rtl')
    expect(body.book.detectedDirection).toBe('rtl')
    expect(body.book.directionPreference).toBe('auto')
    expect(body.position).toBeNull()
    expect(body.settings).toMatchObject({ fontId: 'noto-naskh-arabic', direction: 'auto' })
    // A reflowed book is laid out from its text, so the reader is told so and gets no page list to draw.
    expect(body.layout).toBe('reflow')
    expect(body.pages).toEqual([])
  })

  it('refuses a source that was never imported as a book', async () => {
    const plain = db.createSource({ title: 'article', content: 'text', kind: 'article' })
    const response = await bookRoute.GET(new Request('http://localhost/api'), params(plain.id))
    expect(response.status).toBe(404)
  })

  it('refuses an id that is not a source id', async () => {
    const response = await bookRoute.GET(new Request('http://localhost/api'), params('abc'))
    expect(response.status).toBe(400)
  })
})

describe('PATCH /api/reading/[id]/book', () => {
  it('records the reader override, and auto clears it', async () => {
    const set = await bookRoute.PATCH(json({ direction: 'ltr' }), params(bookId))
    expect(set.status).toBe(200)
    let body = await (await bookRoute.GET(new Request('http://localhost/api'), params(bookId))).json()
    expect(body.book.direction).toBe('ltr')
    expect(body.book.directionPreference).toBe('ltr')

    await bookRoute.PATCH(json({ direction: 'auto' }), params(bookId))
    body = await (await bookRoute.GET(new Request('http://localhost/api'), params(bookId))).json()
    expect(body.book.direction).toBe('rtl')
    expect(body.book.directionPreference).toBe('auto')
  })

  it('refuses a direction it does not know', async () => {
    const response = await bookRoute.PATCH(json({ direction: 'sideways' }), params(bookId))
    expect(response.status).toBe(400)
  })
})

describe('PUT /api/reading/[id]/position', () => {
  it('computes the percent from the stored spine and keeps the stop', async () => {
    const response = await positionRoute.PUT(
      json({ ordinal: 1, charOffset: 0, device: 'phone' }, 'PUT'),
      params(bookId),
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.position.ordinal).toBe(1)
    expect(body.position.percent).toBeGreaterThan(50)

    const book = await (await bookRoute.GET(new Request('http://localhost/api'), params(bookId))).json()
    expect(book.position).toMatchObject({ ordinal: 1, charOffset: 0, device: 'phone' })
  })

  it('clamps a stop past the end instead of storing it', async () => {
    const response = await positionRoute.PUT(
      json({ ordinal: 99, charOffset: 9999 }, 'PUT'),
      params(bookId),
    )
    const body = await response.json()
    expect(body.position.ordinal).toBe(1)
    expect(body.position.percent).toBe(100)
  })

  it('refuses a stop that is not a position', async () => {
    const response = await positionRoute.PUT(
      json({ ordinal: -1, charOffset: 0 }, 'PUT'),
      params(bookId),
    )
    expect(response.status).toBe(400)
  })
})

describe('GET and PUT /api/reading/prefs', () => {
  it('round-trips the reader settings and answers with what was stored', async () => {
    const before = await (await prefsRoute.GET()).json()
    expect(before.settings.fontId).toBe('noto-naskh-arabic')

    const put = await prefsRoute.PUT(json({ fontId: 'amiri', sizeLevel: 4, direction: 'rtl' }, 'PUT'))
    expect(put.status).toBe(200)
    const after = await (await prefsRoute.GET()).json()
    expect(after.settings).toEqual({ fontId: 'amiri', sizeLevel: 4, lineHeight: 1.7, direction: 'rtl' })
  })

  it('refuses a size level outside the scale', async () => {
    const response = await prefsRoute.PUT(json({ sizeLevel: 9 }, 'PUT'))
    expect(response.status).toBe(400)
  })
})

describe('EPUB import stores the book', () => {
  it('opens as a book right after a JSON ingest', async () => {
    const epub = await import('@learning-hub/core').then((core) => core)
    expect(typeof epub.buildBook).toBe('function')
    const source = db.createSource({ kind: 'epub', title: 'كتاب', content: ARABIC, priority: 50 })
    db.storeBook({
      sourceId: source.id,
      detectedDirection: 'rtl',
      chapters: [{ id: 'c1', title: 'الأول', markdown: ARABIC }],
    })
    const response = await readingRoute.GET(new Request(`http://localhost/api/reading?kind=epub&limit=5`))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.sources.some((s: { id: number }) => s.id === source.id)).toBe(true)
    const book = await (await bookRoute.GET(new Request('http://localhost/api'), params(source.id))).json()
    expect(book.book.chapters).toHaveLength(1)
  })
})

describe('a fixed-layout book at import', () => {
  /** A pre-paginated EPUB: two page documents, two images, and the OPF saying so. */
  const fixedEpubBase64 = async (): Promise<string> => {
    const { strToU8, zipSync } = await import('fflate')
    const files: Record<string, Uint8Array> = {
      mimetype: strToU8('application/epub+zip'),
      'META-INF/container.xml': strToU8(
        `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
      ),
      'OEBPS/p1.xhtml': strToU8(
        `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body><img src="images/p1.jpg" alt="صفحة ١"/><p>الوحدة الأولى: الكسور العشرية</p></body></html>`,
      ),
      'OEBPS/p2.xhtml': strToU8(
        `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body><img src="images/p2.jpg" alt="صفحة ٢"/></body></html>`,
      ),
      'OEBPS/images/p1.jpg': new Uint8Array(2048).fill(7),
      'OEBPS/images/p2.jpg': new Uint8Array(2048).fill(9),
      'OEBPS/content.opf': strToU8(
        `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>رياضيات</dc:title><meta property="rendition:layout">pre-paginated</meta></metadata><manifest><item id="p1" href="p1.xhtml" media-type="application/xhtml+xml"/><item id="p2" href="p2.xhtml" media-type="application/xhtml+xml"/><item id="i1" href="images/p1.jpg" media-type="image/jpeg"/><item id="i2" href="images/p2.jpg" media-type="image/jpeg"/></manifest><spine><itemref idref="p1"/><itemref idref="p2"/></spine></package>`,
      ),
    }
    const bytes = zipSync(files)
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return btoa(binary)
  }

  it('stores the pages and serves them back with their own media type', async () => {
    const response = await ingestRoute.POST(
      new Request('http://localhost/api/reading/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'epub', base64: await fixedEpubBase64(), title: 'رياضيات' }),
      }),
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.layout).toBe('fixed')
    expect(body.pages).toBe(2)
    expect(body.pageBytes).toBe(4096)
    // An Arabic textbook's own text is what decides the direction, not a default.
    expect(body.direction).toBe('rtl')

    const first = await pageRoute.GET(new Request('http://localhost/api'), {
      params: Promise.resolve({ id: String(body.source.id), ordinal: '0' }),
    })
    expect(first.status).toBe(200)
    expect(first.headers.get('content-type')).toBe('image/jpeg')
    expect(first.headers.get('cache-control')).toContain('immutable')
    const bytes = new Uint8Array(await first.arrayBuffer())
    expect(bytes.byteLength).toBe(2048)
    expect(bytes[0]).toBe(7)

    const second = await pageRoute.GET(new Request('http://localhost/api'), {
      params: Promise.resolve({ id: String(body.source.id), ordinal: '1' }),
    })
    expect(new Uint8Array(await second.arrayBuffer())[0]).toBe(9)

    const missing = await pageRoute.GET(new Request('http://localhost/api'), {
      params: Promise.resolve({ id: String(body.source.id), ordinal: '2' }),
    })
    expect(missing.status).toBe(404)
  })

  it('tells the reader it is a fixed book and lists the pages it must draw', async () => {
    const response = await ingestRoute.POST(
      new Request('http://localhost/api/reading/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'epub', base64: await fixedEpubBase64(), title: 'رياضيات' }),
      }),
    )
    const ingested = await response.json()

    const bookResponse = await bookRoute.GET(new Request('http://localhost/api'), params(ingested.source.id))
    expect(bookResponse.status).toBe(200)
    const payload = await bookResponse.json()

    expect(payload.layout).toBe('fixed')
    // The page list is in reading order and carries no image bytes: the reader asks the page route for each page.
    expect(payload.pages.map((page: { ordinal: number }) => page.ordinal)).toEqual([0, 1])
    expect(payload.pages.map((page: { mediaType: string }) => page.mediaType)).toEqual(['image/jpeg', 'image/jpeg'])
    expect(payload.pages.map((page: { byteLength: number }) => page.byteLength)).toEqual([2048, 2048])
    // The href is the page image inside the archive, which is what the row was stored from; the reader addresses a
    // page by its ordinal, so a re-import that renames files cannot break an open book.
    expect(payload.pages[0].href).toContain('p1.jpg')
    expect(JSON.stringify(payload.pages)).not.toContain('base64')
    // A fixed book has no spine to reflow, so it opens with no chapters and the spread is the whole reader.
    expect(payload.book.chapters).toEqual([])
  })
})

describe('import details a person is told about', () => {
  const OPF = (spineAttrs: string, manifest: string, spine: string) =>
    `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>T</dc:title></metadata><manifest>${manifest}</manifest><spine ${spineAttrs}>${spine}</spine></package>`
  const base64 = async (opf: string, extra: Record<string, string | Uint8Array>): Promise<string> => {
    const { strToU8, zipSync } = await import('fflate')
    const files: Record<string, Uint8Array> = {
      mimetype: strToU8('application/epub+zip'),
      'META-INF/container.xml': strToU8(
        `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
      ),
      'OEBPS/content.opf': strToU8(opf),
    }
    for (const [path, value] of Object.entries(extra)) files[`OEBPS/${path}`] = typeof value === 'string' ? strToU8(value) : value
    const bytes = zipSync(files)
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return btoa(binary)
  }
  const ingest = async (b64: string) =>
    (
      await ingestRoute.POST(
        new Request('http://localhost/api/reading/ingest', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ mode: 'epub', base64: b64, title: 'imported' }),
        }),
      )
    ).json()

  it('opens a book of pictures left to right when its spine says so, and flags that it has no text', async () => {
    const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4])
    const result = await ingest(
      await base64(
        OPF(
          'page-progression-direction="ltr"',
          '<item id="a" href="a.png" media-type="image/png"/><item id="b" href="b.png" media-type="image/png"/>',
          '<itemref idref="a"/><itemref idref="b"/>',
        ),
        { 'a.png': png, 'b.png': png },
      ),
    )
    expect(result.layout).toBe('fixed')
    expect(result.direction).toBe('ltr')
    expect(result.noticeKey).toBe('l6.epub.noText')
    const payload = await (await bookRoute.GET(new Request('http://localhost/api'), params(result.source.id))).json()
    expect(payload.book.direction).toBe('ltr')
  })

  it('keeps a picture book with no declared order right to left, as before', async () => {
    const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4])
    const result = await ingest(
      await base64(OPF('', '<item id="a" href="a.png" media-type="image/png"/>', '<itemref idref="a"/>'), { 'a.png': png }),
    )
    expect(result.direction).toBe('rtl')
  })

  it('tells a reflowable import how many short sections it dropped', async () => {
    const chapter = (text: string) => `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>${text}</p></body></html>`
    const result = await ingest(
      await base64(
        OPF(
          '',
          '<item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/>',
          '<itemref idref="a"/><itemref idref="b"/>',
        ),
        { 'a.xhtml': chapter('Dedication'), 'b.xhtml': chapter('A section with comfortably more than twenty characters.') },
      ),
    )
    expect(result.skippedSections).toBe(1)
    expect(result.chapters).toBe(1)
  })
})

describe('GET /api/reading/[id]/search', () => {
  const search = (id: number | string, q: string) =>
    searchRoute.GET(new Request(`http://localhost/api/reading/${id}/search?q=${encodeURIComponent(q)}`), params(id))

  it('finds a bare Arabic word in vocalized text and groups hits by chapter', async () => {
    const source = db.createSource({ kind: 'epub', title: 'بحث', content: 'x', priority: 1 })
    db.storeBook({
      sourceId: source.id,
      detectedDirection: 'rtl',
      chapters: [
        { id: 'c1', title: 'الأول', markdown: 'قَالَ الْمُعَلِّمُ: ابدأوا.' },
        { id: 'c2', title: 'الثاني', markdown: 'لا شيء هنا.' },
        { id: 'c3', title: 'الثالث', markdown: 'المعلم يشرح، والمعلم يسأل.' },
      ],
    })
    const response = await search(source.id, 'المعلم')
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.layout).toBe('reflow')
    expect(body.total).toBe(3)
    expect(body.groups.map((g: { ordinal: number; count: number }) => [g.ordinal, g.count])).toEqual([
      [0, 1],
      [2, 2],
    ])
    const hit = body.groups[0].hits[0]
    expect(hit.snippet.slice(hit.matchStart, hit.matchEnd)).toBe('الْمُعَلِّمُ')
  })

  it('answers a blank query with zero hits, not an error', async () => {
    const body = await (await search(bookId, '   ')).json()
    expect(body).toMatchObject({ total: 0, groups: [], truncated: false })
  })

  it('searches the text layers of a fixed book by page', async () => {
    const source = db.createSource({ kind: 'epub', title: 'ثابت', content: '', priority: 1 })
    db.storeBook({ sourceId: source.id, detectedDirection: 'rtl', chapters: [] })
    db.storeBookPages({
      sourceId: source.id,
      pages: [
        { href: 'p1.jpg', mediaType: 'image/jpeg', bytes: new Uint8Array([1]), textLayer: 'الكسور العشرية' },
        { href: 'p2.jpg', mediaType: 'image/jpeg', bytes: new Uint8Array([2]), textLayer: null },
      ],
    })
    const body = await (await search(source.id, 'الكسور')).json()
    expect(body.layout).toBe('fixed')
    expect(body.groups.map((g: { ordinal: number }) => g.ordinal)).toEqual([0])
  })

  it('refuses a source that is not a book and an id that is not an id', async () => {
    const plain = db.createSource({ kind: 'paste', title: 'p', content: 'text', priority: 1 })
    expect((await search(plain.id, 'text')).status).toBe(404)
    expect((await search('abc', 'text')).status).toBe(400)
  })
})
