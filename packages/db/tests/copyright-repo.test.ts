/** Copyright: the rights checkbox, the report queue, the takedown and the one author response. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/copyright')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const DAY = 86_400_000

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-copy-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/copyright')
  const { libraryLicences, libraryTakedowns } = await import('../src/schema')
  db.delete(libraryLicences).run()
  db.delete(libraryTakedowns).run()
})

describe('publishing', () => {
  it('records the licence and refuses publishing without the rights checkbox', () => {
    expect(
      R.recordPublish({ itemId: 'i1', author: 'ann', rightsConfirmed: false, now: NOW }, db),
    ).toEqual({
      ok: false,
      error: { code: 'rights_required' },
    })
    expect(
      R.recordPublish(
        { itemId: 'i1', author: 'ann', rightsConfirmed: true, licence: 'CC BY 4.0', now: NOW },
        db,
      ),
    ).toEqual({ ok: true })
    expect(R.licenceFor('i1', db)?.licence).toBe('CC BY 4.0')
  })

  it('pauses publishing for 30 days after three takedowns in 90 days', () => {
    for (const [n, at] of [
      [1, NOW - 3 * DAY],
      [2, NOW - 2 * DAY],
      [3, NOW - DAY],
    ] as const) {
      R.fileCopyrightReport(
        {
          id: `t${n}`,
          itemId: `i${n}`,
          guildId: 1,
          reporter: 'ann',
          originalWork: 'Chapter 4',
          relationship: 'author',
        },
        at,
        db,
      )
      R.takeDown({ id: `t${n}`, decidedBy: 'lea' }, at, db)
    }
    expect(
      R.recordPublish({ itemId: 'i9', author: 'ann', rightsConfirmed: true, now: NOW }, db),
    ).toEqual({
      ok: false,
      error: { code: 'publish_paused' },
    })
  })
})

describe('copyright reports', () => {
  it('needs the original work and the relationship, and waits for a person', () => {
    expect(
      R.fileCopyrightReport(
        {
          id: 't1',
          itemId: 'i1',
          guildId: 1,
          reporter: 'sam',
          originalWork: '',
          relationship: 'author',
        },
        NOW,
        db,
      ),
    ).toEqual({ ok: false, error: { code: 'original_work_required' } })
    const filed = R.fileCopyrightReport(
      {
        id: 't1',
        itemId: 'i1',
        guildId: 1,
        reporter: 'sam',
        originalWork: 'Chapter 4',
        relationship: 'the author',
      },
      NOW,
      db,
    )
    expect(filed.ok && filed.report.state).toBe('reported')
    expect(R.copyrightQueue(1, NOW, db).map((r) => r.id)).toEqual(['t1'])
  })

  it('hides the item from new downloads on a takedown and shows it again on a restore', () => {
    R.fileCopyrightReport(
      {
        id: 't1',
        itemId: 'i1',
        guildId: 1,
        reporter: 'sam',
        originalWork: 'Chapter 4',
        relationship: 'author',
      },
      NOW,
      db,
    )
    expect(R.itemState('i1', db).downloadable).toBe(true)
    R.takeDown({ id: 't1', decidedBy: 'lea' }, NOW, db)
    expect(R.itemState('i1', db)).toMatchObject({ state: 'taken_down', downloadable: false })
    R.restoreItem({ id: 't1', decidedBy: 'lea' }, NOW, db)
    expect(R.itemState('i1', db).downloadable).toBe(true)
  })

  it('lets the author respond once and refuses anyone else', () => {
    R.recordPublish({ itemId: 'i1', author: 'ann', rightsConfirmed: true, now: NOW }, db)
    R.fileCopyrightReport(
      {
        id: 't1',
        itemId: 'i1',
        guildId: 1,
        reporter: 'sam',
        originalWork: 'Chapter 4',
        relationship: 'author',
      },
      NOW,
      db,
    )
    R.takeDown({ id: 't1', decidedBy: 'lea' }, NOW, db)
    expect(R.respondToTakedown({ id: 't1', author: 'sam', body: 'mine' }, db)).toEqual({
      ok: false,
      error: { code: 'not_author' },
    })
    expect(R.respondToTakedown({ id: 't1', author: 'ann', body: 'it is my own work' }, db)).toEqual(
      {
        ok: true,
      },
    )
    expect(R.respondToTakedown({ id: 't1', author: 'ann', body: 'again' }, db)).toEqual({
      ok: false,
      error: { code: 'already_responded' },
    })
  })
})
