/**
 * The at-rest job store (spec 27 ENC-062, migration 685; S6-AE): the run starts with its total,
 * the cursor only moves forward, a crash fails and resumes where it stopped, and finishing flips
 * the setting — enable keeps the KDF parameters, disable drops them. Every run leaves a log row.
 *
 * Migration 685 is registered by a shared edit, so this suite applies it directly on top of the
 * registered set until that lands.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createMigrationContext } from '../src/migrations/runner'
import { vaultAtRestLogMigration } from '../src/migrations/685-vault-at-rest-log'
import {
  applyAtRestEvent,
  convertTableBatch,
  convertibleTableCount,
  finishAtRestJob,
  getAtRestView,
  listAtRestLog,
  progressAtRestJob,
  startAtRestJob,
} from '../src/repos/vault-at-rest'
import type { AtRestParams } from '@learning-hub/core'

let db: LearningHubDB
const T0 = '2026-12-04T10:00:00.000Z'

const params: AtRestParams = {
  v: 1,
  kdf: 'PBKDF2-SHA256',
  iterations: 210_000,
  salt: 'c2FsdA==',
  checkIv: 'aXY=',
  check: 'Y2hlY2s=',
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-at-rest-')), 'at-rest.db') })
  vaultAtRestLogMigration.up(createMigrationContext(db.$client))
})

describe('the at-rest conversion job', () => {
  it('starts off and idle with no parameters', () => {
    const view = getAtRestView({ db })
    expect(view.mode).toBe('off')
    expect(view.job).toEqual({ kind: null, state: 'idle', cursor: 0, total: 0 })
    expect(view.params).toBeNull()
  })

  it('runs an enable: start, forward-only cursor, finish flips the setting and keeps the params', () => {
    const total = convertibleTableCount({ db })
    expect(total).toBeGreaterThan(0)
    const started = startAtRestJob('enable', total, params, T0, { db })
    expect(started).toEqual({ kind: 'enable', state: 'running', cursor: 0, total })

    expect(() => progressAtRestJob(-1, T0, { db })).toThrow(/bad_transition/)
    let step = convertTableBatch(0, 4, { db })
    progressAtRestJob(step.cursor, T0, { db })
    expect(() => progressAtRestJob(step.cursor - 1, T0, { db })).toThrow(/bad_transition/)
    while (!step.done) step = convertTableBatch(step.cursor, 4, { db })
    progressAtRestJob(step.cursor, T0, { db })

    const view = finishAtRestJob(T0, { db })
    expect(view.mode).toBe('on')
    expect(view.job.state).toBe('done')
    expect(view.params).toEqual(params)

    const log = listAtRestLog(20, { db })
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ kind: 'enable', total, result: 'done', finishedAt: T0 })
  })

  it('refuses a second start while one runs, and a disable drops the parameters at the finish', () => {
    const total = convertibleTableCount({ db })
    startAtRestJob('disable', total, null, T0, { db })
    expect(() => startAtRestJob('enable', total, params, T0, { db })).toThrow(/bad_transition/)

    applyAtRestEvent({ type: 'fail' }, T0, { db })
    expect(getAtRestView({ db }).job.state).toBe('failed')
    expect(() => progressAtRestJob(1, T0, { db })).toThrow(/bad_transition/)

    applyAtRestEvent({ type: 'resume' }, T0, { db })
    const step = convertTableBatch(getAtRestView({ db }).job.cursor, total, { db })
    expect(step.done).toBe(true)
    progressAtRestJob(step.cursor, T0, { db })

    const view = finishAtRestJob(T0, { db })
    expect(view.mode).toBe('off')
    expect(view.params).toBeNull()

    const log = listAtRestLog(20, { db })
    expect(log).toHaveLength(2)
    expect(log[0]).toMatchObject({ kind: 'disable', result: 'done' })
  })
})
