/**
 * The body cap has to match the schema the route declares. Six routes declared a cap larger than
 * the 1 MiB `readJson` default and passed nothing, so the reader refused a body the schema accepted:
 * a workspace backup over 1 MiB could not be verified or restored, an EPUB import 413'd on its own
 * 50 MiB limit before the archive was ever looked at, and the reader's page text, OCR text layers
 * and the task CSV import were each cut off at a tenth of what their schemas allow.
 *
 * Two-sided on purpose, for every route: a body over 1 MiB is now read and its content lands, and a
 * body over the declared cap is still refused. The fix moves each cap to the number its schema
 * states; it does not remove any cap. The bodies are generated, so the suite carries no fixtures.
 */
import { randomBytes } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-readjson-')), 'db.sqlite')

const MiB = 1024 * 1024

let H: {
  ingest: typeof import('@/server/handlers/reading/ingest/route')
  backup: typeof import('@/server/handlers/backup/workspace/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  readerPages: typeof import('@/server/handlers/reader/documents/[id]/pages/route')
  textLayers: typeof import('@/server/handlers/reader/documents/[id]/text-layers/route')
  tasksImport: typeof import('@/server/handlers/tasks/import/route')
  tasksCommit: typeof import('@/server/handlers/tasks/import/commit/route')
}

/** A real source row: the reader routes check the caller's seat in the source's workspace first. */
let docId = 0

beforeAll(async () => {
  H = {
    ingest: await import('@/server/handlers/reading/ingest/route'),
    backup: await import('@/server/handlers/backup/workspace/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    readerPages: await import('@/server/handlers/reader/documents/[id]/pages/route'),
    textLayers: await import('@/server/handlers/reader/documents/[id]/text-layers/route'),
    tasksImport: await import('@/server/handlers/tasks/import/route'),
    tasksCommit: await import('@/server/handlers/tasks/import/commit/route'),
  }
  // `ownerHeaders` pairs the owner and opens the database this suite's temp path names; the source
  // row is created after it so the reader routes have a real row to check a seat against.
  ownerHeaders()
  const dbm = await import('@learning-hub/db')
  docId = dbm.createSource({ title: 'Body cap probe', content: 'Page text.' }).id
})

const enc = new TextEncoder()

function json(url: string, body: unknown): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/** A request whose body arrives in chunks, so no Content-Length is declared. */
function streamed(url: string, body: ReadableStream<Uint8Array>): Request {
  return new Request(url, {
    method: 'POST',
    body,
    headers: { 'content-type': 'application/json' },
    // @ts-expect-error Node's fetch needs duplex for stream bodies
    duplex: 'half',
  })
}

interface Probe {
  pulls: number
  cancelled: boolean
}

/** `count` chunks of 1 MiB, produced on demand from one reused buffer. */
function megabyteChunks(count: number, probe: Probe, first = '') {
  const chunk = new Uint8Array(MiB).fill(0x41) // 'A'
  let sent = 0
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (first) controller.enqueue(enc.encode(first))
    },
    pull(controller) {
      if (sent >= count) return controller.close()
      sent += 1
      probe.pulls += 1
      controller.enqueue(chunk.slice())
    },
    cancel() {
      probe.cancelled = true
    },
  })
}

/**
 * Text with no repetition to compress away, so the zip it ends up in stays close to its own size.
 * A seeded generator was the first attempt and deflate folded it 44:1: an LCG's low bits cycle.
 */
function noise(chars: number): string {
  return randomBytes(Math.ceil((chars * 3) / 4))
    .toString('base64')
    .slice(0, chars)
}

describe('POST /api/reading/ingest body cap', () => {
  // The schema allows 50 MiB of base64 for an EPUB and no bound at all on a Markdown body, so the
  // reader's cap is what decides. It used to be the 1 MiB default.
  const content =
    `# A long book\n\n${'The quick brown fox jumps over the lazy dog. '.repeat(40_000)}`.trim()

  it('reads a Markdown import of more than 1 MiB', async () => {
    expect(enc.encode(JSON.stringify({ content })).length).toBeGreaterThan(1.5 * MiB)
    const res = await H.ingest.POST(
      json('http://localhost/api/reading/ingest', {
        mode: 'markdown',
        title: 'A long book',
        content,
      }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.characters).toBe(content.length)
  })

  it('still refuses a body past the 50 MiB the schema declares', async () => {
    const probe: Probe = { pulls: 0, cancelled: false }
    const res = await H.ingest.POST(
      streamed(
        'http://localhost/api/reading/ingest',
        megabyteChunks(80, probe, '{"mode":"epub","base64":"'),
      ),
    )
    expect(res.status).toBe(413)
    expect(probe.cancelled).toBe(true)
    // 50 MiB cap plus its 64 KiB wrapper allowance: the reader stops around the 51st chunk of 80.
    expect(probe.pulls).toBeLessThanOrEqual(55)
  })
})

describe('POST /api/backup/workspace body cap', () => {
  async function workspace(name: string): Promise<string> {
    const res = await H.workspaces.POST(
      json('http://localhost/api/workspaces', { action: 'create', name }),
    )
    const body = await res.json()
    return body.workspace.id as string
  }

  /** A real workspace whose backup is larger than 1 MiB once base64'd. */
  async function largeWorkspace(name: string): Promise<{ id: string; archive: string }> {
    const id = await workspace(name)
    // Five pages at the page schema's 500k-character ceiling, filled with text that does not
    // compress, so the zip stays over 1 MiB.
    for (let i = 0; i < 5; i += 1) {
      const res = await H.pages.POST(
        json(`http://localhost/api/pages?workspaceId=${id}`, {
          title: `Page ${i}`,
          markdown: noise(480_000),
        }),
      )
      expect(res.status).toBe(201)
    }
    const zip = await H.backup.GET(
      new Request(`http://localhost/api/backup/workspace?workspaceId=${id}`),
    )
    expect(zip.status).toBe(200)
    expect(zip.headers.get('x-backup-pages')).toBe('5')
    const archive = Buffer.from(new Uint8Array(await zip.arrayBuffer())).toString('base64')
    expect(archive.length).toBeGreaterThan(1.2 * MiB)
    return { id, archive }
  }

  it('restores an archive of more than 1 MiB into another workspace', async () => {
    const { archive } = await largeWorkspace('Large')
    const target = await workspace('Target')
    const res = await H.backup.POST(
      json(`http://localhost/api/backup/workspace?workspaceId=${target}`, {
        action: 'restore',
        mode: 'merge',
        archive,
      }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.created).toBe(5)
    // The restore really landed: the target now holds the five pages.
    const after = await H.backup.GET(
      new Request(`http://localhost/api/backup/workspace?workspaceId=${target}`),
    )
    expect(after.headers.get('x-backup-pages')).toBe('5')
  })

  it('still refuses a body past the 64 MiB the schema declares', async () => {
    const target = await workspace('Refuse')
    const probe: Probe = { pulls: 0, cancelled: false }
    const res = await H.backup.POST(
      streamed(
        `http://localhost/api/backup/workspace?workspaceId=${target}`,
        megabyteChunks(66, probe, '{"action":"verify","archive":"'),
      ),
    )
    expect(res.status).toBe(413)
    expect(probe.cancelled).toBe(true)
    expect(probe.pulls).toBeLessThanOrEqual(66)
    // Nothing was created from a body that was never read.
    const after = await H.backup.GET(
      new Request(`http://localhost/api/backup/workspace?workspaceId=${target}`),
    )
    expect(after.headers.get('x-backup-pages')).toBe('0')
  })
})

describe('PUT /api/reader/documents/:id/pages body cap', () => {
  // The route checks the caller's seat in the source's workspace before it reads a body, so the
  // document has to be a real source row (seeded in the file-level beforeAll).
  let ctx: { params: Promise<{ id: string }> }
  let url = ''
  beforeAll(() => {
    ctx = { params: Promise.resolve({ id: String(docId) }) }
    url = `http://localhost/api/reader/documents/${docId}/pages`
  })

  it('stores a page batch of more than 1 MiB', async () => {
    const text = noise(400_000)
    const body = { pages: [1, 2, 3].map((page) => ({ page, text })) }
    expect(enc.encode(JSON.stringify(body)).length).toBeGreaterThan(1.1 * MiB)
    const res = await H.readerPages.PUT(json(url, body), ctx)
    expect(res.status).toBe(200)
    const list = await (await H.readerPages.GET(new Request(url), ctx)).json()
    expect(list.pages.map((p: { page: number }) => p.page)).toEqual([1, 2, 3])
    expect(list.pages[0].text).toBe(text)
  })

  it('still refuses a body past the cap its page text implies', async () => {
    const probe: Probe = { pulls: 0, cancelled: false }
    const res = await H.readerPages.PUT(
      streamed(url, megabyteChunks(10, probe, '{"pages":[{"page":1,"text":"')),
      ctx,
    )
    expect(res.status).toBe(413)
    expect(probe.cancelled).toBe(true)
  })
})

describe('PUT /api/reader/documents/:id/text-layers body cap', () => {
  // Same source row as the pages block above, whose stored pages this block's recognizer writes
  // over.
  let ctx: { params: Promise<{ id: string }> }
  let url = ''
  beforeAll(() => {
    ctx = { params: Promise.resolve({ id: String(docId) }) }
    url = `http://localhost/api/reader/documents/${docId}/text-layers`
  })

  it('stores a text-layer batch of more than 1 MiB', async () => {
    const text = noise(400_000)
    const body = {
      language: 'eng',
      modelVersion: 'test-1',
      pages: [1, 2, 3].map((page) => ({ page, text, boxes: [], confidence: 1 })),
    }
    expect(enc.encode(JSON.stringify(body)).length).toBeGreaterThan(1.1 * MiB)
    const res = await H.textLayers.PUT(json(url, body), ctx)
    expect(res.status).toBe(200)
  })

  it('still refuses a body past the cap its page text implies', async () => {
    const probe: Probe = { pulls: 0, cancelled: false }
    const res = await H.textLayers.PUT(
      streamed(url, megabyteChunks(10, probe, '{"language":"eng","modelVersion":"x","pages":[')),
      ctx,
    )
    expect(res.status).toBe(413)
    expect(probe.cancelled).toBe(true)
  })
})

describe('task import body cap', () => {
  /** A CSV over 1 MiB that is still under the importer's 5,000-row cap. */
  function bigCsv(rows = 2_400): string {
    const lines = ['title,due date']
    for (let i = 0; i < rows; i += 1) lines.push(`${noise(480)}-${i},2027-01-20`)
    return `${lines.join('\n')}\n`
  }

  it('previews a CSV of more than 1 MiB and counts every row', async () => {
    const csv = bigCsv()
    expect(enc.encode(JSON.stringify({ csv })).length).toBeGreaterThan(1.1 * MiB)
    const res = await H.tasksImport.POST(json('http://localhost/api/tasks/import', { csv }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.preview.ok).toBe(true)
    expect(body.preview.counts.create).toBe(2_400)
  })

  it('commits a CSV of more than 1 MiB and creates the tasks', async () => {
    const csv = bigCsv()
    const res = await H.tasksCommit.POST(
      json('http://localhost/api/tasks/import/commit', {
        csv,
        counts: { create: 2_400, merge: 0, skip: 0 },
      }),
    )
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.created).toBe(2_400)
  })

  it('still refuses a body past the cap its csv column implies', async () => {
    for (const [name, post] of [
      ['preview', H.tasksImport.POST],
      ['commit', H.tasksCommit.POST],
    ] as const) {
      const probe: Probe = { pulls: 0, cancelled: false }
      const res = await post(
        streamed(
          `http://localhost/api/tasks/import${name === 'commit' ? '/commit' : ''}`,
          megabyteChunks(10, probe, '{"csv":"'),
        ),
      )
      expect(res.status, name).toBe(413)
      expect(probe.cancelled, name).toBe(true)
    }
  })
})
