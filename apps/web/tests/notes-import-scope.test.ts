/**
 * An import job id from the address is the caller's job, and the rollback deletes nothing otherwise
 * (#7089).
 *
 * `POST /api/notes/import/[id]/rollback` deletes the notes a job created, and it asked only for
 * `content.delete`. The job carries `requestedBy`, which the route now writes from the principal, so
 * the read and the rollback both answer for the caller's own jobs. The assertions here are on the
 * rows, not on the status code: a refusal that deleted a note would be the hole wearing a 404.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { getDb, importJobs, importedObjects, notes } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-import-scope-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let owner: TestOwner

const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

/** A completed job, one imported note, and the provenance row that names it. */
function jobWithNote(requestedBy: string): { jobId: number; noteId: number } {
  const db = getDb()
  const iso = new Date().toISOString()
  const noteId = db
    .insert(notes)
    .values({ title: `Imported by ${requestedBy}`, content: 'body', updatedAt: iso })
    .returning()
    .all()[0]!.id
  const jobId = db
    .insert(importJobs)
    .values({
      source: 'markdown',
      status: 'completed',
      fingerprint: `fp-${requestedBy}-${noteId}`,
      requestedBy,
      createdAt: iso,
    })
    .returning()
    .all()[0]!.id
  db.insert(importedObjects)
    .values({
      jobId,
      objectType: 'note',
      objectId: noteId,
      sourceKind: 'markdown',
      sourceKey: 'a.md',
      importedAt: iso,
    })
    .run()
  return { jobId, noteId }
}

const noteExists = (id: number) =>
  getDb().select({ id: notes.id }).from(notes).where(eq(notes.id, id)).all().length === 1

const jobStatus = (id: number) =>
  getDb().select({ status: importJobs.status }).from(importJobs).where(eq(importJobs.id, id)).get()
    ?.status

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
})

/**
 * A dry run the confirm step can write, with one note in its payload.
 *
 * `POST /api/notes/import/:id/confirm` writes the payload the dry run stored, so the job here is
 * `dry_run` with a fingerprint the request repeats, which is the state the route expects.
 */
function dryRunJob(requestedBy: string): { jobId: number; fingerprint: string } {
  const db = getDb()
  const iso = new Date().toISOString()
  const fingerprint = `fp-dry-${requestedBy}-${Math.random().toString(36).slice(2)}`
  const jobId = db
    .insert(importJobs)
    .values({
      source: 'markdown',
      status: 'dry_run',
      fingerprint,
      requestedBy,
      payload: {
        notes: [
          {
            sourceKey: `dry-${fingerprint}.md`,
            title: `Dry ${fingerprint}`,
            content: 'body',
          },
        ],
      },
      createdAt: iso,
    })
    .returning()
    .all()[0]!.id
  return { jobId, fingerprint }
}

const noteCount = () => getDb().select({ id: notes.id }).from(notes).all().length

describe('GET /api/notes/import/:id', () => {
  it('answers 404 for a job another actor asked for', async () => {
    const { jobId } = jobWithNote('actor-somebody-else')
    const H = await import('@/server/handlers/notes/import/[id]/route')
    const res = await H.GET(owner.request(`/api/notes/import/${jobId}`), segment(jobId))
    expect(res.status).toBe(404)
  })

  it('answers a pre-change job on an install with one actor', async () => {
    // Every job written before the route passed the principal says 'local'. On an install with one
    // actor there is exactly one possible owner, so it is admitted; on any other install it is not,
    // because 'local' would name every caller at once.
    const { jobId } = jobWithNote('local')
    const H = await import('@/server/handlers/notes/import/[id]/route')
    const res = await H.GET(owner.request(`/api/notes/import/${jobId}`), segment(jobId))
    expect(res.status).toBe(200)
  })

  it('answers the job the caller asked for', async () => {
    const { jobId } = jobWithNote(owner.actorId)
    const H = await import('@/server/handlers/notes/import/[id]/route')
    const res = await H.GET(owner.request(`/api/notes/import/${jobId}`), segment(jobId))
    expect(res.status).toBe(200)
  })
})

describe('POST /api/notes/import/:id/rollback', () => {
  it('deletes nothing when the job is another actor’s', async () => {
    const { jobId, noteId } = jobWithNote('actor-somebody-else')
    const H = await import('@/server/handlers/notes/import/[id]/rollback/route')
    const res = await H.POST(
      owner.request(`/api/notes/import/${jobId}/rollback`, { method: 'POST' }),
      segment(jobId),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
    // The rows, not the status: the note the job created is still there, the job is still completed,
    // and its provenance row was not consumed by the refusal.
    expect(noteExists(noteId)).toBe(true)
    expect(jobStatus(jobId)).toBe('completed')
    expect(
      getDb().select().from(importedObjects).where(eq(importedObjects.jobId, jobId)).all().length,
    ).toBe(1)
  })

  it('removes the notes when the job is the caller’s own', async () => {
    const { jobId, noteId } = jobWithNote(owner.actorId)
    const H = await import('@/server/handlers/notes/import/[id]/rollback/route')
    const res = await H.POST(
      owner.request(`/api/notes/import/${jobId}/rollback`, { method: 'POST' }),
      segment(jobId),
    )
    expect(res.status).toBe(200)
    expect(noteExists(noteId)).toBe(false)
    expect(jobStatus(jobId)).toBe('rolled_back')
  })
})

describe('POST /api/notes/import/:id/confirm', () => {
  it('writes nothing when the job is another actor’s (#7757)', async () => {
    // The confirm route wrote the payload the job carried, and it selected the job by id alone, so
    // any caller holding `content.create` wrote another actor's dry run into their own workspace.
    const { jobId, fingerprint } = dryRunJob('actor-somebody-else')
    const before = noteCount()
    const H = await import('@/server/handlers/notes/import/[id]/confirm/route')
    const res = await H.POST(
      owner.request(`/api/notes/import/${jobId}/confirm`, {
        method: 'POST',
        json: { fingerprint },
      }),
      segment(jobId),
    )
    expect(res.status).toBe(404)
    // The rows, not the status: a refusal that wrote the notes would be the hole wearing a 404.
    expect(noteCount()).toBe(before)
    expect(jobStatus(jobId)).toBe('dry_run')
  })

  it('writes the notes when the job is the caller’s own', async () => {
    const { jobId, fingerprint } = dryRunJob(owner.actorId)
    const before = noteCount()
    const H = await import('@/server/handlers/notes/import/[id]/confirm/route')
    const res = await H.POST(
      owner.request(`/api/notes/import/${jobId}/confirm`, {
        method: 'POST',
        json: { fingerprint },
      }),
      segment(jobId),
    )
    expect(res.status).toBe(200)
    expect(noteCount()).toBe(before + 1)
  })
})
