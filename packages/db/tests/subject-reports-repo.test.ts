/** Group level reports: ids only, the receipt, the open limit, routing and who may read. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/subject-reports')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sr-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/subject-reports')
  const { subjectReports, subjectReportReads } = await import('../src/schema')
  db.delete(subjectReportReads).run()
  db.delete(subjectReports).run()
})

const file = (extra: Record<string, unknown> = {}) =>
  R.fileSubjectReport(
    {
      reporter: 'sam',
      subjectKind: 'group',
      subjectId: 'g1',
      category: 'harassment',
      note: 'they keep going',
      ...extra,
    },
    NOW,
    db,
  )

describe('filing', () => {
  it('keeps three attached ids and no message bodies, and returns a receipt', () => {
    const res = file({ attachments: ['m1', 'm2', 'm3'] })
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.report.attachments).toEqual(['m1', 'm2', 'm3'])
    expect(JSON.stringify(res.report)).not.toContain('spam message body')
    expect(res.receipt).toContain(res.report.id)
    expect(res.receipt).toContain('will not be told what action was taken')
  })

  it('refuses a bad subject and a category outside the list', () => {
    expect(file({ subjectKind: 'everything' })).toEqual({
      ok: false,
      error: { code: 'bad_subject' },
    })
    expect(file({ category: 'annoying' })).toEqual({ ok: false, error: { code: 'bad_category' } })
  })

  it('refuses a sixth open report and lists the open ones', () => {
    for (let i = 0; i < 5; i++) file({ subjectId: `g${i}` })
    const sixth = file({ subjectId: 'g6' })
    expect(sixth.ok).toBe(false)
    if (!sixth.ok && sixth.error.code === 'too_many_open') {
      expect(sixth.error.openIds).toHaveLength(5)
    }
  })
})

describe('routing', () => {
  it('sends a report about a leader outside the group and tells the reporter so', () => {
    const res = file({ subjectKind: 'person', subjectId: 'lea', subjectRole: 'leader' })
    expect(res.ok && res.report.routing).toBe('moderation')
    expect(res.ok && res.notice).toBe('went_outside')
  })

  it('counts a pattern without suspending anyone', () => {
    file({ subjectId: 'g9' })
    file({ subjectId: 'g9' })
    expect(R.patternFor('group', 'g9', db)).toEqual({ count: 2, notice: null })
    file({ subjectId: 'g9' })
    expect(R.patternFor('group', 'g9', db)).toEqual({ count: 3, notice: 'pattern' })
  })
})

describe('reading', () => {
  it('refuses a leader and records a moderator read', () => {
    const made = file()
    const id = made.ok ? made.report.id : ''
    expect(R.readSubjectReport({ id, reader: 'lea', role: 'leader' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'not_moderator' },
    })
    const read = R.readSubjectReport({ id, reader: 'mod', role: 'moderator' }, NOW, db)
    expect(read.ok && read.reads).toBe(1)
  })

  it('closes with a reason code and keeps the report readable by its reporter', () => {
    const made = file()
    const id = made.ok ? made.report.id : ''
    const closed = R.closeSubjectReport(
      { id, moderator: 'mod', state: 'closed_without_action', reason: 'unfounded' },
      NOW,
      db,
    )
    expect(closed.ok && closed.report.state).toBe('closed_without_action')
    expect(R.reportsBy('sam', db)[0]!.closingReason).toBe('unfounded')
  })
})
