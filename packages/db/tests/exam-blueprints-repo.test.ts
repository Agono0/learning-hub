/**
 * Reusable exam blueprints (spec 24/22 ARE-222, validation ARE-227). Runs on a
 * real SQLite file so the blueprint row, the profile it builds and the corpus
 * that stays empty are exercised together.
 *
 * The acceptance case is ARE-222's: applying a blueprint creates structure
 * only, zero questions, and editing the blueprint afterwards changes nothing
 * about the exam already built from it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamBlueprintDraft } from '@learning-hub/core/exam-blueprints'
import type { ExamProfileDraft } from '@learning-hub/core/exam-profiles'

const profileDraft = (): ExamProfileDraft => ({
  nameEn: 'Source paper',
  nameAr: 'ورقة المصدر',
  regionTag: 'any',
  language: 'ar',
  sourceNote: '',
  config: {
    timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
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
        id: 'reading',
        nameEn: 'Reading',
        nameAr: 'قراءة',
        count: 10,
        minutes: 30,
        mix: [{ type: 'choice', weight: 1 }],
        lockOnLeave: false,
      },
      {
        id: 'writing',
        nameEn: 'Writing',
        nameAr: 'كتابة',
        count: 5,
        minutes: 30,
        mix: [{ type: 'typed', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
})

const blueprintDraft = (over: Partial<ExamBlueprintDraft> = {}): ExamBlueprintDraft => ({
  nameEn: 'Two-section paper',
  nameAr: 'ورقة بقسمين',
  config: profileDraft().config,
  provenance: { source: 'exam', ref: null },
  authorCredit: 'أ. أحمد',
  ...over,
})

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'examblueprints-')), 'db.sqlite'),
  })
  const profiles = await import('../src/repos/exam-profiles')
  const blueprints = await import('../src/repos/exam-blueprints')
  const corpus = await import('../src/repos/exam-corpus')
  const profile = profiles.createExamProfile(profileDraft(), { db, workspaceId: 'local' })
  return { db, profiles, blueprints, corpus, profile }
}

describe('exam blueprints', () => {
  it('stores a blueprint with its provenance and author credit', async () => {
    const { db, blueprints, profile } = await setup()
    const created = blueprints.createExamBlueprint(
      blueprintDraft({ provenance: { source: 'exam', ref: String(profile.id) } }),
      { db },
    )
    expect(created.id).toBeGreaterThan(0)
    expect(created.provenance).toEqual({ source: 'exam', ref: String(profile.id) })
    expect(created.authorCredit).toBe('أ. أحمد')
    expect(blueprints.listExamBlueprints({ db }).map((b) => b.nameEn)).toEqual([
      'Two-section paper',
    ])
    expect(blueprints.blueprintSourceProfile(created.id, { db, workspaceId: 'local' })?.id).toBe(
      profile.id,
    )
  })

  it('refuses a structure that breaks a rule and names the issue', async () => {
    const { db, blueprints } = await setup()
    const bad = blueprintDraft()
    bad.config = {
      ...bad.config,
      timing: { totalMinutes: 20, allowPause: false, randomSectionOrder: false },
    }
    expect(() => blueprints.createExamBlueprint(bad, { db })).toThrow(/section_minutes_not_total/)
  })

  it('ARE-222 acceptance: applying creates structure only, zero questions', async () => {
    const { db, blueprints, corpus } = await setup()
    const created = blueprints.createExamBlueprint(blueprintDraft(), { db })
    const built = blueprints.createProfileFromBlueprint(
      created.id,
      {
        nameEn: 'Built from blueprint',
        nameAr: 'مبنية من المخطط',
        regionTag: 'any',
        language: 'ar',
        sourceNote: '',
      },
      { db, workspaceId: 'local' },
    )
    expect(built).not.toBeNull()
    expect(built!.config.sections.map((s) => s.id)).toEqual(['reading', 'writing'])
    expect(corpus.listExamQuestions(built!.id, { db })).toEqual([])
  })

  it('editing the blueprint afterwards changes nothing about the built profile', async () => {
    const { db, blueprints } = await setup()
    const created = blueprints.createExamBlueprint(blueprintDraft(), { db })
    const built = blueprints.createProfileFromBlueprint(
      created.id,
      {
        nameEn: 'Built from blueprint',
        nameAr: 'مبنية من المخطط',
        regionTag: 'any',
        language: 'ar',
        sourceNote: '',
      },
      { db, workspaceId: 'local' },
    )
    blueprints.updateExamBlueprint(
      created.id,
      blueprintDraft({
        config: {
          ...blueprintDraft().config,
          timing: { totalMinutes: 60, allowPause: true, randomSectionOrder: true },
        },
      }),
      { db },
    )
    const reread = blueprints.getExamBlueprint(created.id, { db })
    expect(reread?.config.timing.allowPause).toBe(true)
    const builtReread = (await import('../src/repos/exam-profiles')).getExamProfile(built!.id, {
      db,
      workspaceId: 'local',
    })
    expect(builtReread?.config.timing.totalMinutes).toBe(60)
    expect(builtReread?.config.timing.allowPause).toBe(false)
  })

  it('retires a blueprint out of the live list and refuses edits after that', async () => {
    const { db, blueprints } = await setup()
    const created = blueprints.createExamBlueprint(blueprintDraft(), { db })
    expect(blueprints.retireExamBlueprint(created.id, { db })).toBe(true)
    expect(blueprints.listExamBlueprints({ db })).toEqual([])
    expect(blueprints.listExamBlueprints({ db, includeRetired: true })).toHaveLength(1)
    expect(blueprints.updateExamBlueprint(created.id, blueprintDraft(), { db })).toBeNull()
  })

  it('ARE-227 rule 1: validation names the section the corpus cannot supply', async () => {
    const { blueprints } = await setup()
    const issues = blueprints.validateExamBlueprintDraft(blueprintDraft(), {
      available: { choice: 3, typed: 5 },
    })
    const short = issues.find((i) => i.code === 'section_questions_short')
    expect(short?.sectionId).toBe('reading')
    expect(short?.params).toEqual({ needed: 10, available: 3 })
  })

  it('reports a name already in use by a live blueprint', async () => {
    const { db, blueprints } = await setup()
    blueprints.createExamBlueprint(blueprintDraft(), { db })
    expect(blueprints.examBlueprintNameTaken('Two-section paper', { db })).toBe(true)
    expect(blueprints.examBlueprintNameTaken('Other name', { db })).toBe(false)
  })
})
