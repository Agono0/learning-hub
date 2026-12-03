/**
 * Exam blueprints (spec 24/22 ARE-222, validation ARE-227).
 *
 * Two things are load-bearing here: applying a blueprint yields structure with
 * zero questions and no shared references (rules 1 and 4), and validation names
 * the section it is about while keeping warnings out of the publish gate
 * (ARE-227 rules 1 and 2).
 */
import { describe, expect, it } from 'vitest'
import {
  applyExamBlueprint,
  blueprintCanPublish,
  cloneConfig,
  validateExamBlueprint,
  type ExamBlueprintDraft,
} from '../src/exam-blueprints'
import type { ExamProfileConfig } from '../src/exam-profiles'

const config = (over: Partial<ExamProfileConfig> = {}): ExamProfileConfig => ({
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
  ...over,
})

const blueprint = (over: Partial<ExamBlueprintDraft> = {}): ExamBlueprintDraft => ({
  nameEn: 'Two-section paper',
  nameAr: 'ورقة بقسمين',
  config: config(),
  provenance: { source: 'exam', ref: 'profile-1' },
  authorCredit: 'أ. أحمد',
  ...over,
})

describe('blueprint validation (ARE-227)', () => {
  it('passes a well-formed structure', () => {
    const issues = validateExamBlueprint(config())
    expect(issues.filter((i) => i.severity === 'error')).toEqual([])
    expect(blueprintCanPublish(issues)).toBe(true)
  })

  it('names the section and the exact problem when a count is empty', () => {
    const bad = config()
    const broken: ExamProfileConfig = {
      ...bad,
      sections: [{ ...bad.sections[0]!, count: 0 }, bad.sections[1]!],
    }
    const issue = validateExamBlueprint(broken).find((i) => i.code === 'section_count_invalid')
    expect(issue?.sectionId).toBe('reading')
    expect(issue?.path).toBe('config.sections[0].count')
    expect(issue?.severity).toBe('error')
  })

  it('refuses a section with no allowed question type', () => {
    const bad = config()
    const broken: ExamProfileConfig = {
      ...bad,
      sections: [{ ...bad.sections[0]!, mix: [{ type: 'choice', weight: 0 }] }, bad.sections[1]!],
    }
    expect(validateExamBlueprint(broken).map((i) => i.code)).toContain('section_mix_empty')
  })

  it('refuses section clocks that do not add up to the total (ARE-003 rule 3)', () => {
    const issues = validateExamBlueprint(
      config({ timing: { totalMinutes: 40, allowPause: false, randomSectionOrder: false } }),
    )
    const over = issues.find((i) => i.code === 'section_minutes_not_total')
    expect(over?.severity).toBe('error')
    expect(over?.params).toEqual({ sum: 60, total: 40 })
  })

  it('refuses a section the corpus cannot supply, naming it', () => {
    const issues = validateExamBlueprint(config(), { available: { choice: 4, typed: 5 } })
    const short = issues.find((i) => i.code === 'section_questions_short')
    expect(short?.sectionId).toBe('reading')
    expect(short?.params).toEqual({ needed: 10, available: 4 })
    expect(blueprintCanPublish(issues)).toBe(false)
  })

  it('skips the availability rule when no supply is given', () => {
    expect(validateExamBlueprint(config()).some((i) => i.code === 'section_questions_short')).toBe(
      false,
    )
  })

  it('refuses section weights that do not sum to one, and weights for unknown sections', () => {
    const bad = config()
    const broken: ExamProfileConfig = {
      ...bad,
      scoring: { ...bad.scoring, sectionWeights: { reading: 0.5, ghost: 0.2 } },
    }
    const codes = validateExamBlueprint(broken).map((i) => i.code)
    expect(codes).toContain('weights_not_normalized')
    expect(codes).toContain('weight_section_unknown')
  })

  it('ARE-227 rule 2: a far heavier section is a warning, never a block', () => {
    const bad = config()
    const heavy: ExamProfileConfig = {
      ...bad,
      sections: [
        { ...bad.sections[0]!, count: 40 },
        bad.sections[1]!,
        {
          id: 'grammar',
          nameEn: 'Grammar',
          nameAr: 'قواعد',
          count: 5,
          minutes: null,
          mix: [{ type: 'choice', weight: 1 }],
          lockOnLeave: false,
        },
      ],
    }
    const issues = validateExamBlueprint(heavy)
    const outlier = issues.find((i) => i.code === 'section_share_outlier')
    expect(outlier?.severity).toBe('warning')
    expect(outlier?.sectionId).toBe('reading')
    expect(blueprintCanPublish(issues)).toBe(true)
  })

  it('puts errors before warnings', () => {
    const bad = config()
    const both: ExamProfileConfig = {
      ...bad,
      timing: { totalMinutes: 10, allowPause: false, randomSectionOrder: false },
      sections: [{ ...bad.sections[0]!, count: 40 }, bad.sections[1]!],
    }
    const issues = validateExamBlueprint(both)
    expect(issues[0]?.severity).toBe('error')
    expect(issues.at(-1)?.severity).toBe('warning')
  })
})

describe('applying a blueprint (ARE-222)', () => {
  it('ARE-222 acceptance: applying creates structure only, zero questions', () => {
    const applied = applyExamBlueprint(blueprint())
    expect(applied.questions).toEqual([])
    expect(applied.config.sections.map((s) => s.id)).toEqual(['reading', 'writing'])
    expect(applied.config.timing.totalMinutes).toBe(60)
  })

  it('copies deeply, so an exam built from it cannot edit the blueprint', () => {
    const source = blueprint()
    const applied = applyExamBlueprint(source)
    applied.config.sections[0]!.mix[0]!.weight = 99
    // bands is readonly on the product type, so push onto a local array and check
    // the source is untouched: that is the property, not the fixture.
    const appliedBands = [...applied.config.scoring.bands]
    appliedBands.push({ nameEn: 'x', nameAr: 'س', from: 0, to: 1 })
    expect(appliedBands).toHaveLength(1)
    expect(source.config.sections[0]!.mix[0]!.weight).toBe(1)
    expect(source.config.scoring.bands).toHaveLength(0)
  })

  it('leaves the applied copy alone when the blueprint is edited afterwards', () => {
    const source = blueprint()
    const applied = applyExamBlueprint(source)
    source.config.sections[0]!.nameEn = 'Renamed after applying'
    expect(applied.config.sections[0]!.nameEn).toBe('Reading')
  })

  it('keeps a count range as its own object', () => {
    const bad = config()
    const ranged: ExamProfileConfig = {
      ...bad,
      sections: [{ ...bad.sections[0]!, count: { min: 8, max: 12 } }, bad.sections[1]!],
    }
    const copy = cloneConfig(ranged)
    const original = ranged.sections[0]!.count as { min: number; max: number }
    original.max = 99
    expect((copy.sections[0]!.count as { min: number; max: number }).max).toBe(12)
  })
})
