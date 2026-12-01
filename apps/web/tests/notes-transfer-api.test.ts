/**
 * Notes import/export API tests (bundle 9, spec 15/05 and 15/06).
 *
 * Drives the real handlers against a temp SQLite database, the same pattern as
 * notes-project-linking.test.ts: export (csv / markdown zip / archive zip),
 * the import dry run (markdown folder and CSV), confirm with the fingerprint
 * rule, repeat-import skip, and rollback.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { unzipSync, strFromU8 } from 'fflate'
import { readNotesArchive } from '@learning-hub/core/export'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-notes-transfer-')), 'transfer.db')
process.env.LEARNING_HUB_DB = tempDbFile

const json = (method: string, body: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const url = (p: string) => `http://localhost${p}`
const b64 = (text: string) => Buffer.from(text, 'utf8').toString('base64')

type Handlers = {
  notes: typeof import('@/server/handlers/notes/route')
  exportRoute: typeof import('@/server/handlers/notes/export/route')
  importRoute: typeof import('@/server/handlers/notes/import/route')
  importId: typeof import('@/server/handlers/notes/import/[id]/route')
  confirm: typeof import('@/server/handlers/notes/import/[id]/confirm/route')
  rollback: typeof import('@/server/handlers/notes/import/[id]/rollback/route')
}

let H: Handlers

beforeAll(async () => {
  H = {
    notes: await import('@/server/handlers/notes/route'),
    exportRoute: await import('@/server/handlers/notes/export/route'),
    importRoute: await import('@/server/handlers/notes/import/route'),
    importId: await import('@/server/handlers/notes/import/[id]/route'),
    confirm: await import('@/server/handlers/notes/import/[id]/confirm/route'),
    rollback: await import('@/server/handlers/notes/import/[id]/rollback/route'),
  }
})

async function createNote(title: string, content = '', fields?: Record<string, string>) {
  const res = await H.notes.POST(
    new Request(url('/api/notes'), json('POST', { title, content, fields })),
  )
  const body = (await res.json()) as { note: { id: number } }
  return body.note.id
}

async function noteTitles(): Promise<string[]> {
  const res = await H.notes.GET(new Request(url('/api/notes')))
  const body = (await res.json()) as { notes: { title: string }[] }
  return body.notes.map((note) => note.title)
}

const params = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })

describe('GET /api/notes/export', () => {
  it('exports the workspace as a CSV with a BOM and a UTF-8 file name', async () => {
    await createNote('ملخص المحاضرة', 'أول سطر', { course: 'فيزياء' })
    await createNote('Second note', 'links to [[ملخص المحاضرة]]')

    const res = await H.exportRoute.GET(new Request(url('/api/notes/export?format=csv')))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
    expect(res.headers.get('content-disposition')).toContain("filename*=UTF-8''")
    // res.text() would strip a BOM; assert it on the raw bytes instead.
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    const text = strFromU8(bytes)
    expect(text).toContain('ملخص المحاضرة')
    expect(text).toContain('property:course')
  })

  it('exports a readable markdown bundle (one .md per note)', async () => {
    const res = await H.exportRoute.GET(new Request(url('/api/notes/export?format=markdown')))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('application/zip')
    const zip = unzipSync(new Uint8Array(await res.arrayBuffer()))
    const names = Object.keys(zip)
    expect(names).toContain('README.md')
    const markdownNames = names.filter((name) => name.endsWith('.md') && name !== 'README.md')
    expect(markdownNames.length).toBeGreaterThanOrEqual(2)
    const arabic = markdownNames.find((name) => name.includes('ملخص المحاضرة'))
    expect(arabic).toBeTruthy()
    expect(strFromU8(zip[arabic!]!)).toContain('أول سطر')
  })

  it('exports a restorable archive the reader verifies', async () => {
    const res = await H.exportRoute.GET(new Request(url('/api/notes/export?format=archive')))
    expect(res.status).toBe(200)
    const read = readNotesArchive(new Uint8Array(await res.arrayBuffer()))
    expect(read.ok).toBe(true)
    if (!read.ok) return
    const titles = read.archive.notes.map((note) => note.title)
    expect(titles).toContain('ملخص المحاضرة')
    expect(titles).toContain('Second note')
    expect(read.archive.links.length).toBe(1)
  })

  it('exports one note by id and 404s for a missing one', async () => {
    const list = await H.notes.GET(new Request(url('/api/notes')))
    const first = ((await list.json()) as { notes: { id: number }[] }).notes[0]!
    const res = await H.exportRoute.GET(
      new Request(url(`/api/notes/export?format=archive&noteId=${first.id}`)),
    )
    expect(res.status).toBe(200)
    const read = readNotesArchive(new Uint8Array(await res.arrayBuffer()))
    expect(read.ok && read.archive.notes).toHaveLength(1)

    const missing = await H.exportRoute.GET(
      new Request(url('/api/notes/export?format=archive&noteId=999999')),
    )
    expect(missing.status).toBe(404)
  })

  it('refuses a format it does not serve (PDF is a later slice)', async () => {
    const res = await H.exportRoute.GET(new Request(url('/api/notes/export?format=pdf')))
    expect(res.status).toBe(400)
  })
})

describe('POST /api/notes/import (dry run) and confirm', () => {
  const files = [
    { path: 'Alpha.md', bytesBase64: b64('Alpha body links to [[Beta]]') },
    { path: 'Beta.md', bytesBase64: b64('---\ntitle: Beta\ncourse: bio\n---\nBeta body') },
  ]

  it('runs a markdown dry run without writing a single note', async () => {
    const before = await noteTitles()
    const res = await H.importRoute.POST(
      new Request(url('/api/notes/import'), json('POST', { source: 'markdown', files })),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      job: { id: number; status: string; fingerprint: string }
      report: {
        counts: { pages: number; links: number; properties: number }
        issues: unknown[]
      }
    }
    expect(body.job.id).toBeGreaterThan(0)
    expect(body.report.counts.pages).toBe(2)
    expect(body.report.counts.links).toBe(1)
    expect(body.report.counts.properties).toBeGreaterThanOrEqual(1)
    expect(await noteTitles()).toEqual(before)
  })

  it('refuses to confirm with the wrong fingerprint (IPT-001 rule 6)', async () => {
    const dryRun = await H.importRoute.POST(
      new Request(url('/api/notes/import'), json('POST', { source: 'markdown', files })),
    )
    const { job } = (await dryRun.json()) as { job: { id: number } }
    const res = await H.confirm.POST(
      new Request(
        url(`/api/notes/import/${job.id}/confirm`),
        json('POST', { fingerprint: 'wrong' }),
      ),
      params(job.id),
    )
    expect(res.status).toBe(400)
  })

  it('confirms with the stored fingerprint, then skips a repeat import', async () => {
    const dryRun = await H.importRoute.POST(
      new Request(url('/api/notes/import'), json('POST', { source: 'markdown', files })),
    )
    const { job } = (await dryRun.json()) as { job: { id: number; fingerprint: string } }

    const confirm = await H.confirm.POST(
      new Request(
        url(`/api/notes/import/${job.id}/confirm`),
        json('POST', { fingerprint: job.fingerprint }),
      ),
      params(job.id),
    )
    expect(confirm.status).toBe(200)
    const confirmed = (await confirm.json()) as { created: number; status: string }
    expect(confirmed.created).toBe(2)
    expect(confirmed.status).toBe('completed')
    const titles = await noteTitles()
    expect(titles).toContain('Alpha')
    expect(titles).toContain('Beta')

    // The same files again: the default choice is skip, so nothing duplicates.
    const again = await H.importRoute.POST(
      new Request(url('/api/notes/import'), json('POST', { source: 'markdown', files })),
    )
    const againJob = (await again.json()) as { job: { id: number; fingerprint: string } }
    const repeat = await H.confirm.POST(
      new Request(
        url(`/api/notes/import/${againJob.job.id}/confirm`),
        json('POST', { fingerprint: againJob.job.fingerprint }),
      ),
      params(againJob.job.id),
    )
    const repeated = (await repeat.json()) as { created: number; skipped: number }
    expect(repeated.created).toBe(0)
    expect(repeated.skipped).toBe(2)

    // Roll the second job back: it created nothing, so nothing is removed.
    const rolledBack = await H.rollback.POST(
      new Request(url(`/api/notes/import/${againJob.job.id}/rollback`), { method: 'POST' }),
      params(againJob.job.id),
    )
    expect(rolledBack.status).toBe(200)
  })

  it('rolls back a confirmed import, removing only what it created', async () => {
    const dryRun = await H.importRoute.POST(
      new Request(
        url('/api/notes/import'),
        json('POST', { source: 'markdown', files: [{ path: 'Gamma.md', bytesBase64: b64('g') }] }),
      ),
    )
    const { job } = (await dryRun.json()) as { job: { id: number; fingerprint: string } }
    await H.confirm.POST(
      new Request(
        url(`/api/notes/import/${job.id}/confirm`),
        json('POST', { fingerprint: job.fingerprint }),
      ),
      params(job.id),
    )
    expect(await noteTitles()).toContain('Gamma')

    const res = await H.rollback.POST(
      new Request(url(`/api/notes/import/${job.id}/rollback`), { method: 'POST' }),
      params(job.id),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { removed: number; status: string }
    expect(body.removed).toBe(1)
    expect(body.status).toBe('rolled_back')
    expect(await noteTitles()).not.toContain('Gamma')
  })

  it('reads back a job with its report (GET /api/notes/import and /:id)', async () => {
    const list = await H.importRoute.GET(new Request('http://localhost/api/notes/import'))
    const { jobs } = (await list.json()) as { jobs: { id: number; status: string }[] }
    expect(jobs.length).toBeGreaterThan(0)

    const one = await H.importId.GET(
      new Request(url(`/api/notes/import/${jobs[0]!.id}`)),
      params(jobs[0]!.id),
    )
    expect(one.status).toBe(200)
    const body = (await one.json()) as { job: { id: number }; report: { counts: unknown } }
    expect(body.job.id).toBe(jobs[0]!.id)
    expect(body.report.counts).toBeTruthy()
  })

  it('dry-runs a CSV: a typed disagreement is skipped and reported', async () => {
    // An explicit mapping types the count column as a number, so the "three"
    // row disagrees with it and is skipped with a named location.
    const csv = 'title,count\nOne,1\nTwo,three\n'
    const res = await H.importRoute.POST(
      new Request(
        url('/api/notes/import'),
        json('POST', {
          source: 'csv',
          fileName: 'counts.csv',
          csvBase64: b64(csv),
          mapping: {
            columns: [
              { column: 'title', target: 'title', type: 'text' },
              { column: 'count', target: 'count', type: 'number' },
            ],
          },
        }),
      ),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      report: {
        counts: { csvRows: number; csvSkippedRows: number }
        issues: { code: string; location: string }[]
      }
    }
    expect(body.report.counts.csvRows).toBe(1)
    expect(body.report.counts.csvSkippedRows).toBe(1)
    const cellIssue = body.report.issues.find((item) => item.code === 'cell-type')
    expect(cellIssue?.location).toContain('count')
  })

  it('rejects a source with missing bytes and a non-UTF-8 CSV', async () => {
    const missing = await H.importRoute.POST(
      new Request(url('/api/notes/import'), json('POST', { source: 'csv', fileName: 'x.csv' })),
    )
    expect(missing.status).toBe(400)

    const bad = Buffer.from([0xff, 0xfe, 0x61]).toString('base64')
    const notUtf8 = await H.importRoute.POST(
      new Request(url('/api/notes/import'), json('POST', { source: 'csv', csvBase64: bad })),
    )
    expect(notUtf8.status).toBe(400)
  })
})
