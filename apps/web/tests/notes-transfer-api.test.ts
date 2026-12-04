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
import { parseCsv } from '@learning-hub/core/import'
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

async function createNote(
  title: string,
  content = '',
  fields?: Record<string, string>,
  extra?: Record<string, unknown>,
) {
  const res = await H.notes.POST(
    new Request(url('/api/notes'), json('POST', { title, content, fields, ...extra })),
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

describe('the CSV round trip: export, import the same file, export again', () => {
  /** The CSV the export route serves, as text. */
  async function exportCsv(): Promise<string> {
    const res = await H.exportRoute.GET(new Request(url('/api/notes/export?format=csv')))
    expect(res.status).toBe(200)
    return strFromU8(new Uint8Array(await res.arrayBuffer()))
  }

  /** Rows of a notes CSV, by title, with the `id` column dropped. */
  function rowsByTitle(csv: string): Map<string, string[][]> {
    const parsed = parseCsv(csv)
    const titleIndex = parsed.header.indexOf('title')
    const idIndex = parsed.header.indexOf('id')
    const rows = new Map<string, string[][]>()
    for (const row of parsed.rows) {
      const key = `${row[titleIndex] ?? ''}`
      const kept = row.filter((_, index) => index !== idIndex)
      const prior = rows.get(key)
      if (prior) prior.push(kept)
      else rows.set(key, [kept])
    }
    return rows
  }

  it('gives every note back unchanged and can still be rolled back', async () => {
    await createNote(
      'Round trip one',
      'First line\n\n- bullet, with a comma\n- and "quotes"',
      { course: 'bio', lecturer: 'Dr. Nour' },
      { status: 'project', supertag: 'BOOK' },
    )
    // A note that came from a Markdown folder import carries a folder, which is
    // exactly the column a re-import used to drop.
    const folderDryRun = await H.importRoute.POST(
      new Request(
        url('/api/notes/import'),
        json('POST', {
          source: 'markdown',
          files: [{ path: 'Bio/Genetics.md', bytesBase64: b64('---\ncourse: bio\n---\nAlleles') }],
        }),
      ),
    )
    const folderJob = (await folderDryRun.json()) as { job: { id: number; fingerprint: string } }
    await H.confirm.POST(
      new Request(
        url(`/api/notes/import/${folderJob.job.id}/confirm`),
        json('POST', { fingerprint: folderJob.job.fingerprint }),
      ),
      params(folderJob.job.id),
    )

    const first = await exportCsv()
    const firstParsed = parseCsv(first)
    // The export's own bookkeeping columns are not the learner's data.
    expect(firstParsed.header).toContain('property:course')
    expect(firstParsed.header).not.toContain('property:source_path')
    expect(firstParsed.header).not.toContain('property:import_job_id')

    const dryRun = await H.importRoute.POST(
      new Request(
        url('/api/notes/import'),
        json('POST', {
          source: 'csv',
          fileName: 'learning-hub-notes.csv',
          csvBase64: b64(first),
        }),
      ),
    )
    expect(dryRun.status).toBe(200)
    const planned = (await dryRun.json()) as {
      job: { id: number; fingerprint: string }
      report: { counts: { csvRows: number }; issues: { code: string; message: string }[] }
    }
    expect(planned.report.counts.csvRows).toBe(firstParsed.rows.length)
    const recognition = planned.report.issues.find((item) => item.code === 'notes-csv')
    expect(recognition?.message).toContain('notes export')

    const confirm = await H.confirm.POST(
      new Request(
        url(`/api/notes/import/${planned.job.id}/confirm`),
        json('POST', { fingerprint: planned.job.fingerprint }),
      ),
      params(planned.job.id),
    )
    expect(confirm.status).toBe(200)
    const confirmed = (await confirm.json()) as { created: number }
    expect(confirmed.created).toBe(firstParsed.rows.length)

    const second = await exportCsv()
    const before = rowsByTitle(first)
    const after = rowsByTitle(second)
    // Every note the export described, plus its re-imported copy, is the same
    // row: same title, folder, status, supertag, timestamps, body and property.
    for (const [title, rows] of before) {
      const copies = after.get(title) ?? []
      expect(copies.length, `rows titled "${title}"`).toBe(rows.length + 1)
      for (const copy of copies) expect(copy).toEqual(rows[0])
    }
    // Named checks, so a failure says which value was lost rather than "a row".
    const header = parseCsv(second).header
    const column = (name: string) => header.indexOf(name)
    const row = (csv: string, title: string) =>
      parseCsv(csv).rows.find((cells) => cells[column('title')] === title) ?? []
    expect(row(second, 'Round trip one')[column('status')]).toBe('project')
    expect(row(second, 'Round trip one')[column('supertag')]).toBe('BOOK')
    expect(row(second, 'Round trip one')[column('created_at')]).toBe(
      row(first, 'Round trip one')[column('created_at')],
    )
    expect(row(second, 'Genetics')[column('folder')]).toBe('Bio')
    expect(row(second, 'Genetics')[column('property:course')]).toBe('bio')

    // Preserved timestamps must not make the import look edited: the rollback
    // still removes exactly the rows it created.
    const rolledBack = await H.rollback.POST(
      new Request(url(`/api/notes/import/${planned.job.id}/rollback`), { method: 'POST' }),
      params(planned.job.id),
    )
    expect(rolledBack.status).toBe(200)
    const rollback = (await rolledBack.json()) as { removed: number; kept: unknown[] }
    expect(rollback.removed).toBe(confirmed.created)
    expect(rollback.kept).toEqual([])
  })

  it('still maps a spreadsheet that is not ours column by column', async () => {
    const foreign = 'title,content,status\nA stranger,body,whatever\n'
    const res = await H.importRoute.POST(
      new Request(
        url('/api/notes/import'),
        json('POST', { source: 'csv', fileName: 'foreign.csv', csvBase64: b64(foreign) }),
      ),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { report: { issues: { code: string }[] } }
    expect(body.report.issues.some((item) => item.code === 'notes-csv')).toBe(false)
  })
})

describe('the Markdown round trip: export a page, import the file, export again', () => {
  /** Every file of the readable Markdown bundle, by path. */
  async function exportMarkdown(): Promise<Map<string, string>> {
    const res = await H.exportRoute.GET(new Request(url('/api/notes/export?format=markdown')))
    expect(res.status).toBe(200)
    const zip = unzipSync(new Uint8Array(await res.arrayBuffer()))
    const files = new Map<string, string>()
    for (const [name, bytes] of Object.entries(zip)) files.set(name, strFromU8(bytes))
    return files
  }

  /** The export's own per-file keys, which must not become page properties. */
  const EXPORTER_KEYS = [
    'learninghub_id',
    'exported_at',
    'app_version',
    'linked_cards',
    'deck_id',
    'created',
    'updated',
    'status',
    'supertag',
    'title',
  ]

  it('gives the note back with its status, supertag, timestamps and body', async () => {
    const content = 'Mitochondria, "the powerhouse"\n\n- line two'
    const id = await createNote(
      'Markdown round trip',
      content,
      { course: 'bio' },
      { status: 'area', supertag: 'PERSON' },
    )
    const first = await exportMarkdown()
    const file = [...first.keys()].find(
      (name) => name.startsWith('Markdown round trip') && name !== 'README.md',
    )
    expect(file).toBeTruthy()

    const dryRun = await H.importRoute.POST(
      new Request(
        url('/api/notes/import'),
        json('POST', {
          source: 'markdown',
          files: [{ path: file!, bytesBase64: b64(first.get(file!) ?? '') }],
        }),
      ),
    )
    expect(dryRun.status).toBe(200)
    const planned = (await dryRun.json()) as {
      job: { id: number; fingerprint: string }
      report: { issues: { code: string }[] }
    }
    // The dry run says the page came from our own export, so nothing is silent.
    expect(planned.report.issues.some((item) => item.code === 'notes-export')).toBe(true)
    await H.confirm.POST(
      new Request(
        url(`/api/notes/import/${planned.job.id}/confirm`),
        json('POST', { fingerprint: planned.job.fingerprint }),
      ),
      params(planned.job.id),
    )

    const list = await H.notes.GET(new Request(url('/api/notes')))
    const rows = (
      (await list.json()) as {
        notes: {
          id: number
          title: string
          content: string
          status: string
          supertag: string | null
          fields: Record<string, string> | null
          createdAt: string
          updatedAt: string
        }[]
      }
    ).notes
    const copies = rows.filter((row) => row.title === 'Markdown round trip')
    expect(copies).toHaveLength(2)
    const original = copies.find((row) => row.id === id)!
    const copy = copies.find((row) => row.id !== id)!

    // The body is the bytes that were exported, with nothing appended.
    expect(copy.content).toBe(content)
    expect(copy.status).toBe('area')
    expect(copy.supertag).toBe('PERSON')
    expect(copy.createdAt).toBe(original.createdAt)
    expect(copy.updatedAt).toBe(original.updatedAt)
    // The exporter's own keys stayed metadata; only the learner's property came back.
    // The import's own bookkeeping is the only thing added.
    expect(copy.fields?.course).toBe('bio')
    expect(
      Object.keys(copy.fields ?? {})
        .filter((key) => key !== 'course')
        .sort(),
    ).toEqual(['import_job_id', 'source_kind', 'source_path'])
    for (const key of EXPORTER_KEYS) expect(copy.fields?.[key]).toBeUndefined()

    // The copy exports to the same file as the original, apart from the note id
    // it now has and the time this export ran.
    const second = await exportMarkdown()
    const files = [...second.keys()].filter(
      (name) => name.startsWith('Markdown round trip') && name !== 'README.md',
    )
    expect(files).toHaveLength(2)
    const withoutIdentity = (markdown: string) =>
      markdown.replace(/^(learninghub_id|exported_at):.*$/gm, '')
    for (const name of files) {
      expect(withoutIdentity(second.get(name) ?? '')).toBe(withoutIdentity(first.get(file!) ?? ''))
    }
  })
})

describe('the archive round trip: the restorable format actually restores', () => {
  it('gives back the status, supertag, timestamps and properties', async () => {
    const content = 'Alleles segregate\n\n- a bullet'
    const id = await createNote(
      'Archive round trip',
      content,
      { course: 'bio' },
      { status: 'resource', supertag: 'CORNELL' },
    )
    const res = await H.exportRoute.GET(new Request(url('/api/notes/export?format=archive')))
    expect(res.status).toBe(200)
    const bytes = new Uint8Array(await res.arrayBuffer())

    const dryRun = await H.importRoute.POST(
      new Request(
        url('/api/notes/import'),
        json('POST', {
          source: 'archive',
          fileName: 'notes.zip',
          archiveBase64: Buffer.from(bytes).toString('base64'),
        }),
      ),
    )
    expect(dryRun.status).toBe(200)
    const planned = (await dryRun.json()) as {
      job: { id: number; fingerprint: string }
      report: { counts: { csvRows: number } }
    }
    const confirm = await H.confirm.POST(
      new Request(
        url(`/api/notes/import/${planned.job.id}/confirm`),
        json('POST', { fingerprint: planned.job.fingerprint }),
      ),
      params(planned.job.id),
    )
    expect(confirm.status).toBe(200)

    const list = await H.notes.GET(new Request(url('/api/notes')))
    const rows = (
      (await list.json()) as {
        notes: {
          id: number
          title: string
          content: string
          status: string
          supertag: string | null
          fields: Record<string, string> | null
          createdAt: string
          updatedAt: string
        }[]
      }
    ).notes
    const copies = rows.filter((row) => row.title === 'Archive round trip')
    expect(copies).toHaveLength(2)
    const original = copies.find((row) => row.id === id)!
    const copy = copies.find((row) => row.id !== id)!

    // The archive carries the note's own values, so the restore writes them.
    expect(copy.content).toBe(content)
    expect(copy.status).toBe('resource')
    expect(copy.supertag).toBe('CORNELL')
    expect(copy.createdAt).toBe(original.createdAt)
    expect(copy.updatedAt).toBe(original.updatedAt)
    // Only the learner's property, plus the import's own bookkeeping.
    expect(Object.keys(copy.fields ?? {}).sort()).toEqual([
      'course',
      'import_job_id',
      'source_kind',
      'source_path',
    ])
  })
})
