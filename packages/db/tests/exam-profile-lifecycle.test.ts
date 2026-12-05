/**
 * Exam profile lifecycle (spec 24/01 ARE-018 from-attempt half, ARE-019).
 * Runs on a real SQLite file: reference counts, the guarded hard delete, the
 * archive/restore pair, and a profile made from a past sitting.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamProfileDraft } from '@learning-hub/core/exam-profiles'
import { copyName } from '@learning-hub/core/exam-profiles'

const draft = (over: Partial<ExamProfileDraft> = {}): ExamProfileDraft => ({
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
  ...over,
})

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'examlife-')), 'db.sqlite') })
}

/** A sitting row for a profile, with the given stored config. */
async function insertAttempt(
  db: Awaited<ReturnType<typeof setup>>,
  profileId: number,
  profileVersion: number,
  configSnapshot: ExamProfileDraft['config'],
) {
  const { examAttempts } = await import('../src/schema')
  const at = '2026-01-10T10:00:00.000Z'
  return db
    .insert(examAttempts)
    .values({
      profileId,
      profileVersion,
      configSnapshot,
      paper: { seed: 7, order: [], report: {}, sections: [] } as never,
      answers: [],
      status: 'submitted',
      startedAt: at,
      endsAt: '2026-01-10T10:30:00.000Z',
      submittedAt: at,
      createdAt: at,
      updatedAt: at,
    })
    .returning()
    .get()
}

describe('reference counts', () => {
  it('count zero for a fresh profile, so it can be hard-deleted', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const p = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    expect(repo.examProfileReferenceCounts(p.id, { db })).toEqual({
      attempts: 0,
      packs: 0,
      examDates: 0,
      questions: 0,
      passages: 0,
    })
    expect(repo.examProfileCanHardDelete(p.id, { db })).toBe(true)
  })

  it('counts sittings, packs, dates, questions and passages per kind', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const { examDates, examPacks, examQuestions, examPassages } = await import('../src/schema')
    const p = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    await insertAttempt(db, p.id, 1, p.config)
    db.insert(examDates).values({ title: 'Exam', date: '2026-06-01', profileId: p.id }).run()
    db.insert(examPacks)
      .values({
        profileId: p.id,
        profileVersion: 1,
        seed: 3,
        configSnapshot: p.config,
        downloadedAt: '2026-01-01T00:00:00.000Z',
        expiresAt: '2026-02-01T00:00:00.000Z',
      })
      .run()
    db.insert(examQuestions)
      .values({
        profileId: p.id,
        stableId: 'q-1',
        type: 'choice',
        level: 'remember',
        prompt: 'Pick one',
        payload: {} as never,
      })
      .run()
    db.insert(examPassages)
      .values({
        profileId: p.id,
        stableId: 'ps-1',
        title: 'Passage',
        body: 'Some words here',
        language: 'en',
      })
      .run()
    expect(repo.examProfileReferenceCounts(p.id, { db })).toEqual({
      attempts: 1,
      packs: 1,
      examDates: 1,
      questions: 1,
      passages: 1,
    })
    expect(repo.examProfileCanHardDelete(p.id, { db })).toBe(false)
  })
})

describe('guarded hard delete', () => {
  it('refuses a referenced profile and reports what points at it', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const p = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    await insertAttempt(db, p.id, 1, p.config)
    const out = repo.deleteExamProfileIfUnreferenced(p.id, { db, workspaceId: 'local' })
    expect(out).toMatchObject({ deleted: false, reason: 'referenced' })
    expect(out.deleted === false && out.reason === 'referenced' && out.counts.attempts).toBe(1)
    expect(repo.getExamProfile(p.id, { db, workspaceId: 'local' })).not.toBeNull()
    expect(repo.listExamProfileVersions(p.id, { db, workspaceId: 'local' })).toHaveLength(1)
  })

  it('removes an unreferenced profile and its version snapshots', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const p = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    repo.updateExamProfile(p.id, draft({ nameEn: 'Second' }), { db, workspaceId: 'local' })
    expect(repo.listExamProfileVersions(p.id, { db, workspaceId: 'local' }).length).toBeGreaterThan(
      0,
    )
    expect(repo.deleteExamProfileIfUnreferenced(p.id, { db, workspaceId: 'local' })).toEqual({
      deleted: true,
    })
    expect(repo.getExamProfile(p.id, { db, workspaceId: 'local' })).toBeNull()
    expect(repo.listExamProfileVersions(p.id, { db, workspaceId: 'local' })).toHaveLength(0)
  })

  it('answers not_found for a missing id', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    expect(repo.deleteExamProfileIfUnreferenced(9999, { db, workspaceId: 'local' })).toEqual({
      deleted: false,
      reason: 'not_found',
    })
  })
})

describe('archive and restore', () => {
  it('archives out of the active list, lists it when archived-only, and restores it', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const p = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    expect(repo.archiveExamProfile(p.id, { db, workspaceId: 'local' })).toBe(true)
    expect(repo.listExamProfiles({ db, workspaceId: 'local' }).map((x) => x.id)).toEqual([])
    expect(
      repo.listExamProfiles({ db, archivedOnly: true, workspaceId: 'local' }).map((x) => x.id),
    ).toEqual([p.id])
    expect(repo.getExamProfile(p.id, { db, workspaceId: 'local' })?.archivedAt).not.toBeNull()
    expect(repo.restoreExamProfile(p.id, { db, workspaceId: 'local' })).toBe(true)
    expect(repo.listExamProfiles({ db, workspaceId: 'local' }).map((x) => x.id)).toEqual([p.id])
    expect(repo.listExamProfiles({ db, archivedOnly: true, workspaceId: 'local' })).toEqual([])
  })

  it('returns false for a missing profile', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    expect(repo.archiveExamProfile(9999, { db, workspaceId: 'local' })).toBe(false)
    expect(repo.restoreExamProfile(9999, { db, workspaceId: 'local' })).toBe(false)
  })
})

describe('profile from a sitting (ARE-018)', () => {
  it('copies the sitting snapshot, not the live profile, and leaves the source alone', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const source = repo.createExamProfile(draft({ nameEn: 'Live', nameAr: 'حي' }), {
      db,
      workspaceId: 'local',
    })
    const sitting = await insertAttempt(db, source.id, source.version, source.config)
    // The live paper changes after the sitting: 30 minutes becomes 45.
    const edited = draft({ nameEn: 'Live', nameAr: 'حي' })
    edited.config.timing.totalMinutes = 45
    repo.updateExamProfile(source.id, edited, { db, workspaceId: 'local' })

    const result = repo.createExamProfileFromAttempt(sitting.id, {
      db,
      workspaceId: 'local',
      namePrefix: { en: `From attempt ${sitting.id}: `, ar: `من المحاولة ${sitting.id}: ` },
      sourceNote: ({ attemptId, profileVersion }) =>
        `From sitting ${attemptId}, profile version ${profileVersion}.`,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected a profile')
    const copy = result.profile
    expect(copy.id).not.toBe(source.id)
    expect(copy.config.timing.totalMinutes).toBe(30)
    expect(copy.config).toEqual(sitting.configSnapshot)
    expect(copy.nameEn).toBe(`From attempt ${sitting.id}: Live`)
    expect(copy.nameAr).toBe(`من المحاولة ${sitting.id}: حي`)
    expect(copy.origin).toBe('user')
    expect(copy.presetId).toBeNull()
    expect(copy.sourceNote).toContain(`From sitting ${sitting.id}`)

    const live = repo.getExamProfile(source.id, { db, workspaceId: 'local' })
    expect(live?.config.timing.totalMinutes).toBe(45)
    expect(live?.nameEn).toBe('Live')
  })

  it('answers not_found for a missing sitting', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    expect(
      repo.createExamProfileFromAttempt(9999, {
        db,
        workspaceId: 'local',
        namePrefix: { en: 'From attempt 9999: ', ar: 'من المحاولة 9999: ' },
        sourceNote: ({ attemptId }) => `From sitting ${attemptId}.`,
      }),
    ).toEqual({ ok: false, reason: 'not_found' })
  })

  it('names the copy through the core rule, in both languages (ARE-018)', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const source = repo.createExamProfile(draft({ nameEn: 'Mock', nameAr: 'تجريبي' }), {
      db,
      workspaceId: 'local',
    })
    const sitting = await insertAttempt(db, source.id, source.version, source.config)
    const result = repo.createExamProfileFromAttempt(sitting.id, {
      db,
      workspaceId: 'local',
      namePrefix: { en: 'Copy of ', ar: 'نسخة من ' },
      sourceNote: ({ attemptId, profileVersion }) => `${attemptId}/${profileVersion}`,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected a profile')
    // The same rule the duplicate path applies: the prefix, then the name, in
    // each language, so a copy is a copy whichever path made it.
    expect(result.profile.nameEn).toBe(copyName('Mock', 'Copy of '))
    expect(result.profile.nameAr).toBe(copyName('تجريبي', 'نسخة من '))
  })
})
