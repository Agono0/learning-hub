/**
 * Accepted health groups (ENC-1229 rule 5): a mark is stored per workspace and group key, accepting
 * twice keeps one row, and taking it back lists the group again. No value is stored anywhere.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  acceptHealthGroup,
  forgetHealthGroup,
  initDb,
  listHealthMarks,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-06-30T12:00:00.000Z'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-health-marks-')), 'h.db') })
})

describe('accepting', () => {
  it('stores the group key and the item ids', () => {
    const mark = acceptHealthGroup(
      { workspaceId: 'w1', groupKey: 'a|b', itemIds: ['a', 'b'] },
      { db, now: NOW },
    )
    expect(mark).toMatchObject({
      workspaceId: 'w1',
      groupKey: 'a|b',
      itemIds: ['a', 'b'],
      acceptedAt: NOW,
    })
    expect(listHealthMarks('w1', { db })).toHaveLength(1)
  })

  it('keeps one row when the same group is accepted twice', () => {
    acceptHealthGroup({ workspaceId: 'w1', groupKey: 'a|b', itemIds: ['a', 'b'] }, { db, now: NOW })
    expect(listHealthMarks('w1', { db })).toHaveLength(1)
  })

  it('keeps workspaces apart', () => {
    acceptHealthGroup({ workspaceId: 'w2', groupKey: 'a|b', itemIds: ['a', 'b'] }, { db, now: NOW })
    expect(listHealthMarks('w1', { db })).toHaveLength(1)
    expect(listHealthMarks('w2', { db })).toHaveLength(1)
  })

  it('refuses a mark with no group key', () => {
    expect(() =>
      acceptHealthGroup({ workspaceId: 'w1', groupKey: '', itemIds: [] }, { db, now: NOW }),
    ).toThrow()
  })
})

describe('forgetting', () => {
  it('takes the acceptance back', () => {
    const result = forgetHealthGroup({ workspaceId: 'w1', groupKey: 'a|b' }, { db })
    expect(result.removed).toBe(1)
    expect(listHealthMarks('w1', { db })).toHaveLength(0)
  })

  it('reports nothing removed when there was no mark', () => {
    expect(forgetHealthGroup({ workspaceId: 'w1', groupKey: 'x|y' }, { db }).removed).toBe(0)
  })
})
