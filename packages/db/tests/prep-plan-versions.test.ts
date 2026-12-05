/**
 * PLN-125 storage: every regenerated plan is a new version, the previous one stays readable, and
 * only the newest three are kept.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-plan-versions-')), 'v.db')

let dbm: typeof import('../src/index')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  dbm = await import('../src/index')
  await dbm.initDb({ path: dbPath })
})

const version = (examId: number, day: number) => ({
  examId,
  createdAt: `2026-12-0${day}T09:00:00.000Z`,
  mode: 'exam-prep',
  inputsHash: `hash-${day}`,
  inputs: { seenCards: 100 + day, meanExamRecall: 0.8, daysLeft: 14 - day, perDay: 30 },
  plan: { days: day },
})

describe('prep plan versions', () => {
  it('stores a version and keeps the previous one readable', () => {
    const first = dbm.savePlanVersion(version(21, 1))
    expect(first.dropped).toBe(0)
    const second = dbm.savePlanVersion(version(21, 2))
    expect(second.dropped).toBe(0)
    const versions = dbm.listPlanVersions(21)
    expect(versions.map((v) => v.createdAt)).toEqual([
      '2026-12-02T09:00:00.000Z',
      '2026-12-01T09:00:00.000Z',
    ])
    expect(JSON.parse(versions[1]!.inputsJson).seenCards).toBe(101)
    expect(JSON.parse(versions[0]!.planJson).days).toBe(2)
  })

  it('keeps only the newest three and reports the dropped count', () => {
    dbm.savePlanVersion(version(21, 3))
    const fourth = dbm.savePlanVersion(version(21, 4))
    expect(fourth.dropped).toBe(1)
    const versions = dbm.listPlanVersions(21)
    expect(versions).toHaveLength(3)
    expect(versions.map((v) => v.inputsHash)).toEqual(['hash-4', 'hash-3', 'hash-2'])
  })

  it('keeps exams separate', () => {
    dbm.savePlanVersion(version(22, 1))
    expect(dbm.listPlanVersions(22)).toHaveLength(1)
    expect(dbm.listPlanVersions(21)).toHaveLength(3)
  })

  it('prunes versions older than the newest kept', () => {
    expect(dbm.prunePlanVersions(21)).toBe(0)
    expect(dbm.listPlanVersions(21)).toHaveLength(3)
  })
})
