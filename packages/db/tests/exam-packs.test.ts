/**
 * Offline exam packs: migration 202 and the pack repo (spec 24/07 ARE-086 to
 * ARE-090). Runs on a real SQLite file so the sealed row, the sweep and the
 * content emptying on sync are exercised together.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { packExpiresAtMs } from '@learning-hub/core/exam-packs'
import type { ExamPaper, ExamProfileDraft } from '@learning-hub/core/exam-profiles'

const profileDraft = (): ExamProfileDraft => ({
  nameEn: 'Mock paper',
  nameAr: 'ورقة تجريبية',
  regionTag: 'any',
  language: 'ar',
  sourceNote: '',
  config: {
    timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
    scoring: {
      pointsPerQuestion: 1,
      negativeFraction: 0,
      partialCredit: 'none',
      sectionWeights: null,
      passFraction: 0.5,
      bands: [],
    },
    sections: [
      {
        id: 'mcq',
        nameEn: 'Multiple choice',
        nameAr: 'اختيار من متعدد',
        count: 2,
        minutes: null,
        mix: [{ type: 'mcq', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
})

const paper: ExamPaper = {
  seed: 7,
  order: ['mcq'],
  sections: [
    {
      id: 'mcq',
      questions: [
        {
          cardId: 1,
          sectionId: 'mcq',
          type: 'mcq',
          prompt: 'Q?',
          options: ['a', 'b'],
          answerIndex: 0,
        },
      ],
    },
  ],
  report: { seed: 7, sections: [], clean: true, summary: 'fixture' },
}

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'exampacks-')), 'db.sqlite') })
  const { examProfilesRepo } = await import('../src/repos')
  const profile = examProfilesRepo.createExamProfile(profileDraft(), { db, workspaceId: 'local' })
  return { db, profile }
}

function packInput(profile: { id: number; version: number; config: ExamProfileDraft['config'] }) {
  return {
    profileId: profile.id,
    profileVersion: profile.version,
    seed: 7,
    paper,
    configSnapshot: profile.config,
    expiresAtMs: packExpiresAtMs(Date.parse('2026-12-01T00:00:00.000Z')),
  }
}

describe('migration 202', () => {
  it('creates the pack table and is idempotent', async () => {
    const { createMigrationContext } = await import('../src/migrations/runner')
    const { examPacksMigration } = await import('../src/migrations/202-exam-packs')
    const db = (await setup()).db
    const ctx = createMigrationContext(db.$client)
    examPacksMigration.up(ctx)
    examPacksMigration.up(ctx)
    expect(ctx.hasTable('exam_packs')).toBe(true)
  })
})

describe('exam pack repo', () => {
  it('seals a pack with its size and expiry, and reads it back with the paper', async () => {
    const { db, profile } = await setup()
    const { examPacksRepo } = await import('../src/repos')
    const pack = examPacksRepo.createExamPack(packInput(profile), {
      db,
      workspaceId: 'local',
      now: new Date('2026-12-01T00:00:00.000Z'),
    })
    expect(pack.state).toBe('downloaded')
    expect(pack.sizeBytes).toBeGreaterThan(0)
    const read = examPacksRepo.getExamPack(pack.id, { db, workspaceId: 'local' })
    expect(read?.paper.sections[0]?.questions[0]?.answerIndex).toBe(0)
  })

  it('lists summaries without the paper, with real state and the stale flag (ARE-090)', async () => {
    const { db, profile } = await setup()
    const { examPacksRepo, examProfilesRepo } = await import('../src/repos')
    examPacksRepo.createExamPack(packInput(profile), {
      db,
      workspaceId: 'local',
      now: new Date('2026-12-01T00:00:00.000Z'),
    })
    let rows = examPacksRepo.listExamPacks({
      db,
      workspaceId: 'local',
      now: new Date('2026-12-02T00:00:00.000Z'),
    })
    expect(rows).toHaveLength(1)
    expect(rows[0]!.stale).toBe(false)
    expect(rows[0]!.state).toBe('downloaded')
    expect('paper' in rows[0]!).toBe(false)
    // The profile moves on: the pack stays on its version and reads stale.
    const changed = profileDraft()
    changed.config.timing.totalMinutes = 45
    examProfilesRepo.updateExamProfile(profile.id, changed, { db, workspaceId: 'local' })
    rows = examPacksRepo.listExamPacks({
      db,
      workspaceId: 'local',
      now: new Date('2026-12-02T00:00:00.000Z'),
    })
    expect(rows[0]!.stale).toBe(true)
    expect(rows[0]!.profileVersion).toBe(profile.version)
    // Past the start-by window, an unstarted pack reads expired.
    rows = examPacksRepo.listExamPacks({
      db,
      workspaceId: 'local',
      now: new Date('2027-02-01T00:00:00.000Z'),
    })
    expect(rows[0]!.state).toBe('expired')
  })

  it('empties the paper content on sync and keeps the row (ARE-088 rule 1)', async () => {
    const { db, profile } = await setup()
    const { examPacksRepo } = await import('../src/repos')
    const pack = examPacksRepo.createExamPack(packInput(profile), { db, workspaceId: 'local' })
    expect(examPacksRepo.markExamPackStarted(pack.id, { db, workspaceId: 'local' })).toBe(true)
    expect(examPacksRepo.markExamPackSynced(pack.id, { db, workspaceId: 'local' })).toBe(true)
    const read = examPacksRepo.getExamPack(pack.id, { db, workspaceId: 'local' })
    expect(read?.state).toBe('synced')
    expect(read?.syncedAt).not.toBeNull()
    expect(read?.paper).toEqual({})
  })

  it('sweeps expired unstarted packs and never a started one (ARE-088 rules 2 and 4)', async () => {
    const { db, profile } = await setup()
    const { examPacksRepo } = await import('../src/repos')
    const old = examPacksRepo.createExamPack(packInput(profile), {
      db,
      workspaceId: 'local',
      now: new Date('2026-12-01T00:00:00.000Z'),
    })
    const started = examPacksRepo.createExamPack(packInput(profile), {
      db,
      workspaceId: 'local',
      now: new Date('2026-12-01T00:00:00.000Z'),
    })
    examPacksRepo.markExamPackStarted(started.id, { db, workspaceId: 'local' })
    const swept = examPacksRepo.sweepExpiredExamPacks({
      db,
      workspaceId: 'local',
      now: new Date('2027-02-01T00:00:00.000Z'),
    })
    expect(swept).toEqual([old.id])
    expect(examPacksRepo.getExamPack(old.id, { db, workspaceId: 'local' })).toBeNull()
    expect(examPacksRepo.getExamPack(started.id, { db, workspaceId: 'local' })?.state).toBe(
      'started',
    )
  })

  it('deletes a pack', async () => {
    const { db, profile } = await setup()
    const { examPacksRepo } = await import('../src/repos')
    const pack = examPacksRepo.createExamPack(packInput(profile), { db, workspaceId: 'local' })
    expect(examPacksRepo.deleteExamPack(pack.id, { db, workspaceId: 'local' })).toBe(true)
    expect(examPacksRepo.getExamPack(pack.id, { db, workspaceId: 'local' })).toBeNull()
  })
})
