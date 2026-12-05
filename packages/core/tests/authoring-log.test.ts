/** The course change log's rules (LMS-167). */
import { describe, expect, it } from 'vitest'
import {
  AUTHORING_LOG_IS_APPEND_ONLY,
  authoringLogCsv,
  authoringLogLine,
  canReadAuthoringLog,
  groupAuthoringLog,
  type AuthoringLogRow,
} from '../src/authoring/log'

const row = (over: Partial<AuthoringLogRow> = {}): AuthoringLogRow => ({
  id: 1,
  courseId: 7,
  version: '2.0',
  actorId: 'ann',
  action: 'updated',
  targetKind: 'lesson',
  targetId: 'lesson-3',
  at: '2026-12-01T10:00:00.000Z',
  ...over,
})

describe('one line per change', () => {
  it('names the action and carries the actor, time and target', () => {
    const line = authoringLogLine(row())
    expect(line.key).toBe('l9.log.action.updated')
    expect(line.params).toMatchObject({
      actor: 'ann',
      at: '2026-12-01T10:00:00.000Z',
      target: 'lesson:lesson-3',
      version: '2.0',
    })
  })

  it('leaves the target empty when the change touched the course itself', () => {
    const line = authoringLogLine(row({ targetKind: null, targetId: null }))
    expect(line.params.target).toBe('')
  })
})

describe('grouping by version', () => {
  it('puts the newest version first and the newest change first inside it', () => {
    const groups = groupAuthoringLog([
      row({ id: 1, version: '1.0', at: '2026-11-01T10:00:00.000Z' }),
      row({ id: 2, version: '2.0', at: '2026-11-02T10:00:00.000Z' }),
      row({ id: 3, version: '2.0', at: '2026-11-03T10:00:00.000Z' }),
      row({ id: 4, version: null, at: '2026-11-04T10:00:00.000Z' }),
    ])
    expect(groups.map((g) => g.version)).toEqual(['2.0', '1.0', null])
    expect(groups[0]!.rows.map((r) => r.id)).toEqual([3, 2])
  })

  it('keeps a change outside a version in its own group at the end', () => {
    const groups = groupAuthoringLog([row({ id: 1, version: null })])
    expect(groups).toHaveLength(1)
    expect(groups[0]!.version).toBeNull()
  })
})

describe('the CSV export', () => {
  it('writes the header and one line per row', () => {
    const csv = authoringLogCsv([
      row(),
      row({ id: 2, version: null, targetKind: null, targetId: null }),
    ])
    const lines = csv.split('\n')
    expect(lines[0]).toBe('id,courseId,version,actorId,action,targetKind,targetId,at')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toBe('1,7,2.0,ann,updated,lesson,lesson-3,2026-12-01T10:00:00.000Z')
    expect(lines[2]).toContain(',,,')
  })

  it('quotes a value that carries a comma or a quote', () => {
    const csv = authoringLogCsv([row({ actorId: 'ann, "the editor"' })])
    expect(csv).toContain('"ann, ""the editor"""')
  })
})

describe('who may read it', () => {
  it('allows the course team and nobody else', () => {
    expect(canReadAuthoringLog('owner')).toBe(true)
    expect(canReadAuthoringLog('author')).toBe(true)
    expect(canReadAuthoringLog('reviewer')).toBe(true)
    expect(canReadAuthoringLog('other')).toBe(false)
  })

  it('states that a correction is a new row', () => {
    expect(AUTHORING_LOG_IS_APPEND_ONLY).toEqual({
      editable: false,
      deletable: false,
      correction: 'new_row',
    })
  })
})
