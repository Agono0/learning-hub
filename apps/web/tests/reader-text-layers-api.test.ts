/**
 * The text layer of a document, end to end (spec 18/15 TLR-002 to TLR-004, migration 701): a PDF is
 * imported through /api/reading, its page text becomes native layers, /api/reader/documents/:id/search
 * finds a match with its page and offset, recognized text written through the text-layers route becomes
 * the page's newest layer, a replaced page leaves its stale layer out, and a scan answers "no text yet".
 * Isolated temp database. CI only.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tl-')), 'api.db')

type Search = typeof import('@/server/handlers/reader/documents/[id]/search/route')
type Layers = typeof import('@/server/handlers/reader/documents/[id]/text-layers/route')
type Pages = typeof import('@/server/handlers/reader/documents/[id]/pages/route')
type Reading = typeof import('@/server/handlers/reading/route')
type Service = typeof import('@/server/page-text-layers')
let S: Search
let L: Layers
let P: Pages
let R: Reading
let svc: Service

beforeAll(async () => {
  S = await import('@/server/handlers/reader/documents/[id]/search/route')
  L = await import('@/server/handlers/reader/documents/[id]/text-layers/route')
  P = await import('@/server/handlers/reader/documents/[id]/pages/route')
  R = await import('@/server/handlers/reading/route')
  svc = await import('@/server/page-text-layers')
})

const ctx = (id: string | number) => ({ params: Promise.resolve({ id: String(id) }) })
const url = (id: number, path: string) => `http://localhost/api/reader/documents/${id}${path}`
const json = (method: string, u: string, body: unknown, headers = ownerHeaders()) =>
  new Request(u, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
const search = async (id: number, q: string) =>
  (await (
    await S.GET(
      new Request(url(id, `/search?q=${encodeURIComponent(q)}`), { headers: ownerHeaders() }),
      ctx(id),
    )
  ).json()) as {
    status: string
    total: number
    stalePages: number[]
    groups: {
      page: number
      count: number
      hits: {
        kind: string
        band?: string
        offset: number
        context: string
        noteKey?: string
        box: unknown
      }[]
    }[]
  }

/** A one page PDF whose page draws `text`. pdf.js rebuilds the xref, so the offsets need not be exact. */
function pdfWith(...pageTexts: string[]): Uint8Array {
  const objs: string[] = []
  const kids = pageTexts.map((_, i) => `${3 + i * 2} 0 R`).join(' ')
  objs.push('<< /Type /Catalog /Pages 2 0 R >>')
  objs.push(`<< /Type /Pages /Kids [${kids}] /Count ${pageTexts.length} >>`)
  const fontRef = 3 + pageTexts.length * 2
  pageTexts.forEach((text, i) => {
    const content = text === '' ? '' : `BT /F1 18 Tf 40 700 Td (${text}) Tj ET`
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${4 + i * 2} 0 R /Resources << /Font << /F1 ${fontRef} 0 R >> >> >>`,
    )
    objs.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
  })
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  let out = '%PDF-1.4\n'
  objs.forEach((o, i) => {
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  out += 'trailer\n<< /Root 1 0 R /Size ' + (objs.length + 1) + ' >>\n%%EOF\n'
  return new TextEncoder().encode(out)
}

async function importPdf(name: string, bytes: Uint8Array) {
  const form = new FormData()
  form.set('file', new File([bytes as BlobPart], name, { type: 'application/pdf' }))
  const res = await R.POST(
    new Request('http://localhost/api/reading', {
      method: 'POST',
      headers: ownerHeaders(),
      body: form,
    }),
  )
  expect(res.status).toBe(200)
  return (await res.json()) as {
    source: { id: number }
    pages: number
    textLayers: number
    recognition: string
  }
}

describe('import fills the layer', () => {
  it('stores a native layer per page that carries text and finds the match', async () => {
    const imported = await importPdf(
      'notes.pdf',
      pdfWith('The mitochondria is the powerhouse', 'Second page about ribosomes'),
    )
    expect(imported.pages).toBe(2)
    expect(imported.textLayers).toBe(2)
    // No recognizer is configured on this build, so no run happens and nothing is invented.
    expect(imported.recognition).toBe('unavailable')
    const found = await search(imported.source.id, 'ribosomes')
    expect(found.status).toBe('ok')
    expect(found.total).toBe(1)
    expect(found.groups[0]).toMatchObject({ page: 2, count: 1 })
    const hit = found.groups[0]!.hits[0]!
    expect(hit.kind).toBe('native')
    expect(hit.context).toContain('ribosomes')
    expect(hit.offset).toBe(hit.context.indexOf('ribosomes'))
    expect(hit.noteKey).toBeUndefined()
  })

  it('says a scan has no text yet instead of no match, and a recognizer-less run is unavailable', async () => {
    const scan = await importPdf('scan.pdf', pdfWith('', ''))
    expect(scan.textLayers).toBe(0)
    expect(scan.recognition).toBe('unavailable')
    expect((await search(scan.source.id, 'anything')).status).toBe('no-text-yet')
    const run = await L.POST(
      json('POST', url(scan.source.id, '/text-layers'), { language: 'en' }),
      ctx(scan.source.id),
    )
    expect(await run.json()).toEqual({ status: 'unavailable' })
  })
})

describe('recognized text', () => {
  it('is the next revision of its page, labeled, banded, with a box, and searchable', async () => {
    const scan = await importPdf('scan2.pdf', pdfWith('', 'Printed words'))
    const id = scan.source.id
    const boxes = [
      { text: 'Photosynthesis', x0: 0.1, y0: 0.1, x1: 0.4, y1: 0.15, line: 0, word: 0 },
      { text: 'converts', x0: 0.42, y0: 0.1, x1: 0.6, y1: 0.15, line: 0, word: 1 },
      { text: 'light', x0: 0.62, y0: 0.1, x1: 0.7, y1: 0.15, line: 0, word: 2 },
    ]
    const put = await L.PUT(
      json('PUT', url(id, '/text-layers'), {
        language: 'en',
        modelVersion: 'test-model-1',
        pages: [{ page: 1, text: 'Photosynthesis converts light', boxes, confidence: 0.9 }],
      }),
      ctx(id),
    )
    expect(put.status).toBe(200)
    const found = await search(id, 'converts')
    expect(found.total).toBe(1)
    const hit = found.groups[0]!.hits[0]!
    expect(found.groups[0]!.page).toBe(1)
    expect(hit).toMatchObject({ kind: 'recognized', band: 'high', offset: 15 })
    expect(hit.box).toEqual({ x0: 0.42, y0: 0.1, x1: 0.6, y1: 0.15 })
    expect(hit.noteKey).toBe('read.ocr.note.recognized')
  })

  it('refuses a page the document does not have, and a write without the owner', async () => {
    const scan = await importPdf('scan3.pdf', pdfWith(''))
    const body = {
      language: 'en',
      modelVersion: 'm',
      pages: [{ page: 9, text: 'x', boxes: [], confidence: 0.5 }],
    }
    expect(
      (await L.PUT(json('PUT', url(scan.source.id, '/text-layers'), body), ctx(scan.source.id)))
        .status,
    ).toBe(404)
    expect(
      (await L.PUT(json('PUT', url(scan.source.id, '/text-layers'), body, {}), ctx(scan.source.id)))
        .status,
    ).toBe(401)
    expect(
      (await S.GET(new Request(url(scan.source.id, '/search?q=abc')), ctx(scan.source.id))).status,
    ).toBe(401)
  })
})

describe('query rules and staleness', () => {
  it('answers a short query with a hint and a bad id with 400', async () => {
    const doc = await importPdf('short.pdf', pdfWith('Some text here'))
    const short = await search(doc.source.id, 'so')
    expect(short).toMatchObject({ status: 'too-short', total: 0 })
    expect(
      (await S.GET(new Request(url(1, '/search?q=abc'), { headers: ownerHeaders() }), ctx('0')))
        .status,
    ).toBe(400)
  })

  it('folds Arabic the way the shared normalizer does and maps back to the original text', async () => {
    const doc = await importPdf('ar.pdf', pdfWith('x'))
    const id = doc.source.id
    svc.seedNativeLayers(id, [{ page: 3, text: 'كِتَابُ الْعِلْمِ مُفِيدٌ' }])
    // the page must exist in the reader's page list for search to read it
    await P.PUT(
      json('PUT', url(id, '/pages'), { pages: [{ page: 3, text: 'كِتَابُ الْعِلْمِ مُفِيدٌ' }] }),
      ctx(id),
    )
    const found = await search(id, 'العلم')
    expect(found.total).toBe(1)
    expect(found.groups[0]!.hits[0]!.context).toContain('الْعِلْمِ')
  })

  it('leaves a replaced page out until its new text lands, and a re-seed does not stack revisions', async () => {
    const doc = await importPdf('stale.pdf', pdfWith('Original wording about enzymes'))
    const id = doc.source.id
    expect(svc.seedNativeLayers(id, [{ page: 1, text: 'Original wording about enzymes' }])).toBe(0)
    expect(svc.noteLayerChange(id, 1, 'rotate')).toBe(false)
    expect(svc.noteLayerChange(id, 1, 'replace')).toBe(true)
    const stale = await search(id, 'enzymes')
    expect(stale.stalePages).toEqual([1])
    expect(stale.status).toBe('no-text-yet')
    await P.PUT(
      json('PUT', url(id, '/pages'), { pages: [{ page: 1, text: 'Fresh wording about enzymes' }] }),
      ctx(id),
    )
    const fresh = await search(id, 'enzymes')
    expect(fresh.stalePages).toEqual([])
    expect(fresh.groups[0]!.hits[0]!.context).toContain('Fresh')
  })
})
