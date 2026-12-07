/**
 * Notes import jobs (spec 15.6): the dry-run record, the failure record and the saved mappings.
 *
 * The confirm and rollback rules are exercised where they live; this file pins the storage they
 * start from. The rules carried here: a dry run is stored before any note is touched and carries
 * the fingerprint of the input it described, a failure is recorded on the same job rather than in a
 * new one, the job list is a history read newest first, and a mapping's name is its key, so saving
 * the same name again replaces that mapping instead of adding a second one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createImportJob,
  failImportJob,
  findImportMappingByName,
  getImportJob,
  initDb,
  listImportJobs,
  listImportMappings,
  saveImportMapping,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-notes-import-')), 'a.db') })
  setDb(db)
})

describe('a dry-run job', () => {
  it('is stored with the fingerprint it described and nothing marked done', () => {
    const job = createImportJob(
      {
        source: 'markdown-folder',
        fingerprint: 'fp-1',
        fileName: 'notes.zip',
        report: { pages: 3 },
        counts: { pages: 3 },
        payload: { notes: [] },
      },
      { db },
    )
    expect(job.status).toBe('dry_run')
    expect(job.fingerprint).toBe('fp-1')
    expect(job.fileName).toBe('notes.zip')
    expect(job.report).toEqual({ pages: 3 })
    expect(job.requestedBy).toBe('local')
    expect(job.confirmedAt).toBeNull()
    expect(job.completedAt).toBeNull()
    expect(job.failedReason).toBeNull()
    const read = getImportJob(job.id, { db })
    expect(read?.fingerprint).toBe('fp-1')
    expect(read?.payload).toEqual({ notes: [] })
  })

  it('answers nothing for a job that does not exist', () => {
    expect(getImportJob(999_999, { db })).toBeNull()
  })

  it('is listed newest first and only as many as asked for', () => {
    const first = createImportJob({ source: 'csv', fingerprint: 'a', report: {} }, { db })
    const second = createImportJob({ source: 'csv', fingerprint: 'b', report: {} }, { db })
    const third = createImportJob({ source: 'csv', fingerprint: 'c', report: {} }, { db })
    const listed = listImportJobs(2, { db })
    expect(listed.map((j) => j.id)).toEqual([third.id, second.id])
    expect(listed.map((j) => j.id)).not.toContain(first.id)
  })
})

describe('a failed job', () => {
  it('records the reason on the same job, so the history shows one attempt', () => {
    const job = createImportJob({ source: 'csv', fingerprint: 'fp-fail', report: {} }, { db })
    const failed = failImportJob(job.id, 'the file could not be read', { db })
    expect(failed?.status).toBe('failed')
    expect(failed?.failedReason).toBe('the file could not be read')
    expect(getImportJob(job.id, { db })?.status).toBe('failed')
    expect(listImportJobs(50, { db }).filter((j) => j.fingerprint === 'fp-fail')).toHaveLength(1)
  })

  it('answers nothing when the job it names is not there', () => {
    expect(failImportJob(999_999, 'gone', { db })).toBeNull()
  })
})

describe('saved mappings', () => {
  it('creates a mapping under its name and finds it again', () => {
    const saved = saveImportMapping(
      {
        name: 'Notion export',
        sourceKind: 'csv',
        sourceShape: 'title|status',
        mapping: { title: 'Name' },
      },
      { db, nowIso: '2026-12-01T00:00:00.000Z' },
    )
    expect(saved.createdAt).toBe('2026-12-01T00:00:00.000Z')
    expect(findImportMappingByName('Notion export', { db })?.mapping).toEqual({ title: 'Name' })
    expect(findImportMappingByName('never saved', { db })).toBeNull()
  })

  it('replaces the mapping of the same name instead of adding a second one', () => {
    const first = saveImportMapping(
      { name: 'Replaced', sourceKind: 'csv', sourceShape: 'a|b', mapping: { a: 'x' } },
      { db, nowIso: '2026-12-01T00:00:00.000Z' },
    )
    const second = saveImportMapping(
      { name: 'Replaced', sourceKind: 'csv', sourceShape: 'a|c', mapping: { a: 'y' } },
      { db, nowIso: '2026-12-02T00:00:00.000Z' },
    )
    expect(second.id).toBe(first.id)
    expect(second.createdAt).toBe(first.createdAt)
    expect(second.updatedAt).toBe('2026-12-02T00:00:00.000Z')
    expect(second.sourceShape).toBe('a|c')
    expect(second.mapping).toEqual({ a: 'y' })
    expect(listImportMappings({ db }).filter((m) => m.name === 'Replaced')).toHaveLength(1)
  })

  it('lists mappings most recently changed first', () => {
    saveImportMapping(
      { name: 'Older', sourceKind: 'csv', sourceShape: 'a', mapping: {} },
      { db, nowIso: '2026-12-03T00:00:00.000Z' },
    )
    saveImportMapping(
      { name: 'Newer', sourceKind: 'csv', sourceShape: 'b', mapping: {} },
      { db, nowIso: '2026-12-04T00:00:00.000Z' },
    )
    const names = listImportMappings({ db }).map((m) => m.name)
    expect(names.indexOf('Newer')).toBeLessThan(names.indexOf('Older'))
  })
})
