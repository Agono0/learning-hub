/**
 * Exam system profiles (spec 24/01 ARE-001 to ARE-006): validation rules,
 * bundled presets, assembly bridge, paper scoring and version snapshots.
 */
import { describe, expect, it } from 'vitest'
import {
  EXAM_PROFILE_PRESETS,
  PRESET_DISCLAIMER_KEY,
  canonicalJson,
  classifyBand,
  configHash,
  configsEqual,
  findPreset,
  profileQuestionRange,
  resolveSectionCount,
  scorePaper,
  sectionOrder,
  snapshotFor,
  timingPlan,
  validateExamProfile,
  type ExamProfileConfig,
  type ExamProfileDraft,
  type ExamSection,
} from '../src/exam-profiles'

const section = (over: Partial<ExamSection> = {}): ExamSection => ({
  id: 'mcq',
  nameEn: 'Multiple choice',
  nameAr: 'اختيار من متعدد',
  count: 10,
  minutes: null,
  mix: [{ type: 'mcq', weight: 1 }],
  lockOnLeave: false,
  ...over,
})

const config = (over: Partial<ExamProfileConfig> = {}): ExamProfileConfig => ({
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: null,
    bands: [],
  },
  sections: [section()],
  ...over,
})

const draft = (over: Partial<ExamProfileDraft> = {}): ExamProfileDraft => ({
  nameEn: 'My paper',
  nameAr: 'ورقتي',
  regionTag: 'any',
  language: 'ar',
  sourceNote: '',
  config: config(),
  ...over,
})

const codes = (d: ExamProfileDraft) => validateExamProfile(d).map((v) => v.code)

describe('profile validation (ARE-001, ARE-002)', () => {
  it('accepts a valid single-section paper', () => {
    expect(validateExamProfile(draft())).toEqual([])
  })

  it('requires both names', () => {
    expect(codes(draft({ nameEn: '  ' }))).toEqual(['name_missing'])
  })

  it('rejects a paper with no sections', () => {
    expect(codes(draft({ config: config({ sections: [] }) }))).toContain('no_sections')
  })

  it('rejects duplicate and missing section ids', () => {
    const two = config({ sections: [section(), section()] })
    expect(codes(draft({ config: two }))).toContain('section_id_duplicate')
    const blank = config({ sections: [section({ id: ' ' })] })
    expect(codes(draft({ config: blank }))).toContain('section_id_missing')
  })

  it('names the failing section path', () => {
    const two = config({ sections: [section(), section({ id: 'typed', nameAr: '' })] })
    const hit = validateExamProfile(draft({ config: two })).find(
      (v) => v.code === 'section_name_missing',
    )
    expect(hit?.path).toBe('config.sections[1].name')
  })

  it('rejects a zero count and an inverted range', () => {
    expect(codes(draft({ config: config({ sections: [section({ count: 0 })] }) }))).toContain(
      'section_count_invalid',
    )
    expect(
      codes(draft({ config: config({ sections: [section({ count: { min: 8, max: 3 } })] }) })),
    ).toContain('section_count_range_invalid')
  })

  it('rejects a mix with no allowed type or a negative weight', () => {
    expect(
      codes(
        draft({ config: config({ sections: [section({ mix: [{ type: 'mcq', weight: 0 }] })] }) }),
      ),
    ).toContain('section_mix_empty')
    expect(
      codes(
        draft({ config: config({ sections: [section({ mix: [{ type: 'mcq', weight: -1 }] })] }) }),
      ),
    ).toContain('section_mix_weight_invalid')
  })
})

describe('timing rules (ARE-003)', () => {
  it('bounds the total clock to 5 and 600 minutes', () => {
    expect(
      codes(draft({ config: config({ timing: { ...config().timing, totalMinutes: 4 } }) })),
    ).toContain('timing_total_invalid')
    expect(
      codes(draft({ config: config({ timing: { ...config().timing, totalMinutes: 601 } }) })),
    ).toContain('timing_total_invalid')
  })

  it('rejects a section clock longer than the paper', () => {
    expect(codes(draft({ config: config({ sections: [section({ minutes: 40 })] }) }))).toContain(
      'section_minutes_over_total',
    )
  })

  it('requires section clocks to add up to the total when every section is timed', () => {
    const timed = config({
      sections: [section({ minutes: 10 }), section({ id: 'two', minutes: 15 })],
    })
    const hit = validateExamProfile(draft({ config: timed })).find(
      (v) => v.code === 'section_minutes_not_total',
    )
    expect(hit?.params).toEqual({ sum: 25, total: 30 })
  })

  it('allows a shared clock when only some sections are timed', () => {
    const mixed = config({
      sections: [section({ minutes: 10 }), section({ id: 'two', minutes: null })],
    })
    expect(validateExamProfile(draft({ config: mixed }))).toEqual([])
  })

  it('reports the per-section clock plan', () => {
    const mixed = config({
      sections: [section({ minutes: 10, lockOnLeave: true }), section({ id: 'two' })],
    })
    const plan = timingPlan(mixed)
    expect(plan.allSectionsTimed).toBe(false)
    expect(plan.clocks).toEqual([
      { id: 'mcq', minutes: 10, lockOnLeave: true },
      { id: 'two', minutes: null, lockOnLeave: false },
    ])
  })
})

describe('scoring rules (ARE-004, ARE-005)', () => {
  it('rejects a bad point value, a negative fraction of 1 and a bad pass threshold', () => {
    const base = config()
    expect(
      codes(draft({ config: config({ scoring: { ...base.scoring, pointsPerQuestion: 0 } }) })),
    ).toContain('points_invalid')
    expect(
      codes(draft({ config: config({ scoring: { ...base.scoring, negativeFraction: 1 } }) })),
    ).toContain('negative_invalid')
    expect(
      codes(draft({ config: config({ scoring: { ...base.scoring, passFraction: 1 } }) })),
    ).toContain('pass_fraction_invalid')
  })

  it('carries the bounds each refusal names instead of leaving them in the sentence', () => {
    const base = config()
    const paramsFor = (d: ExamProfileDraft) =>
      Object.fromEntries(validateExamProfile(d).map((v) => [v.code, v.params]))
    expect(
      paramsFor(draft({ config: config({ scoring: { ...base.scoring, negativeFraction: 1 } }) }))
        .negative_invalid,
    ).toEqual({ min: 0, max: 1 })
    expect(
      paramsFor(draft({ config: config({ scoring: { ...base.scoring, passFraction: 1 } }) }))
        .pass_fraction_invalid,
    ).toEqual({ min: 0, max: 1 })
    expect(
      paramsFor(
        draft({ config: config({ scoring: { ...base.scoring, sectionWeights: { mcq: 0.5 } } }) }),
      ).weights_not_normalized,
    ).toEqual({ sum: 0.5, target: 1 })
    expect(
      paramsFor(
        draft({
          config: config({
            scoring: {
              ...base.scoring,
              bands: [{ ...base.scoring.bands[0], from: 0.6, to: 0.4 }],
            },
          }),
        }),
      ).band_bounds_invalid,
    ).toEqual({ min: 0, max: 1 })
  })

  it('requires section weights that name real sections and sum to 1', () => {
    const base = config()
    expect(
      codes(
        draft({ config: config({ scoring: { ...base.scoring, sectionWeights: { mcq: 0.5 } } }) }),
      ),
    ).toContain('weights_not_normalized')
    expect(
      codes(
        draft({
          config: config({
            scoring: { ...base.scoring, sectionWeights: { mcq: 0.5, ghost: 0.5 } },
          }),
        }),
      ),
    ).toContain('weight_section_unknown')
  })

  it('rejects bands with a gap and bands that overlap', () => {
    const base = config()
    const gap = config({
      scoring: {
        ...base.scoring,
        bands: [
          { nameEn: 'Low', nameAr: 'منخفض', from: 0, to: 0.4 },
          { nameEn: 'High', nameAr: 'مرتفع', from: 0.6, to: 1 },
        ],
      },
    })
    expect(codes(draft({ config: gap }))).toContain('band_gap')

    const overlap = config({
      scoring: {
        ...base.scoring,
        bands: [
          { nameEn: 'Low', nameAr: 'منخفض', from: 0, to: 0.6 },
          { nameEn: 'High', nameAr: 'مرتفع', from: 0.5, to: 1 },
        ],
      },
    })
    expect(codes(draft({ config: overlap }))).toContain('band_overlap')
  })

  it('rejects a band with no Arabic name', () => {
    const base = config()
    const unnamed = config({
      scoring: {
        ...base.scoring,
        bands: [{ nameEn: 'Low', nameAr: ' ', from: 0, to: 1 }],
      },
    })
    expect(codes(draft({ config: unnamed }))).toContain('band_name_missing')
  })

  it('scores a section with negative marking and never below zero', () => {
    const rule = config({
      sections: [section({ count: 4 })],
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0.25,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: null,
        bands: [],
      },
    })
    const result = scorePaper(rule, [
      {
        id: 'mcq',
        outcomes: [
          { answered: true, correctParts: 1, totalParts: 1 },
          { answered: true, correctParts: 0, totalParts: 1 },
          { answered: false, correctParts: 0, totalParts: 1 },
          { answered: true, correctParts: 0, totalParts: 1 },
        ],
      },
    ])
    expect(result.points).toBe(0.5)
    expect(result.maxPoints).toBe(4)
    expect(result.fraction).toBe(0.125)
    expect(result.passed).toBeNull()
  })

  it('applies section weights and classifies the band', () => {
    const weighted = config({
      sections: [section(), section({ id: 'typed', count: 10 })],
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0,
        partialCredit: 'none',
        sectionWeights: { mcq: 0.5, typed: 0.5 },
        passFraction: 0.5,
        bands: [
          { nameEn: 'Below', nameAr: 'أقل', from: 0, to: 0.5 },
          { nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 },
        ],
      },
    })
    const allRight = (n: number) =>
      Array.from({ length: n }, () => ({ answered: true, correctParts: 1, totalParts: 1 }))
    const result = scorePaper(weighted, [
      { id: 'mcq', outcomes: allRight(10) },
      { id: 'typed', outcomes: allRight(10) },
    ])
    expect(result.fraction).toBe(1)
    expect(result.passed).toBe(true)
    expect(result.band?.nameEn).toBe('Pass')

    const half = scorePaper(weighted, [
      { id: 'mcq', outcomes: allRight(10) },
      {
        id: 'typed',
        outcomes: Array.from({ length: 10 }, () => ({
          answered: true,
          correctParts: 0,
          totalParts: 1,
        })),
      },
    ])
    expect(half.fraction).toBe(0.5)
    expect(half.passed).toBe(true)
  })

  it('classifies the top and bottom of a band', () => {
    const bands = [
      { nameEn: 'Low', nameAr: 'منخفض', from: 0, to: 0.5 },
      { nameEn: 'High', nameAr: 'مرتفع', from: 0.5, to: 1 },
    ]
    expect(classifyBand(0, bands)?.nameEn).toBe('Low')
    expect(classifyBand(0.5, bands)?.nameEn).toBe('Low')
    expect(classifyBand(0.51, bands)?.nameEn).toBe('High')
    expect(classifyBand(1, bands)?.nameEn).toBe('High')
    expect(classifyBand(0.5, [])).toBeNull()
  })
})

describe('assembly bridge (ARE-002 rule 2, ARE-010)', () => {
  it('resolves a fixed count and a seeded range inside its bounds', () => {
    expect(resolveSectionCount(7, () => 0.99)).toBe(7)
    const picked = Array.from({ length: 20 }, (_, i) =>
      resolveSectionCount({ min: 10, max: 12 }, () => i / 20),
    )
    expect(new Set(picked).size).toBe(3)
    expect(Math.min(...picked)).toBe(10)
    expect(Math.max(...picked)).toBe(12)
  })

  it('keeps the profile order unless the paper asks for a shuffle', () => {
    const two = config({ sections: [section(), section({ id: 'typed' })] })
    expect(sectionOrder(two, () => 0.5)).toEqual(['mcq', 'typed'])
    const shuffled = config({
      sections: [section(), section({ id: 'typed' })],
      timing: { ...config().timing, randomSectionOrder: true },
    })
    expect(sectionOrder(shuffled, () => 0.5).sort()).toEqual(['mcq', 'typed'])
  })

  it('reports the question range of a paper', () => {
    const two = config({
      sections: [section({ count: { min: 5, max: 8 } }), section({ id: 'typed', count: 2 })],
    })
    expect(profileQuestionRange(two)).toEqual({ min: 7, max: 10 })
  })
})

describe('versioning (ARE-001 rule 5, ARE-006)', () => {
  it('canonicalizes key order so the same paper hashes the same', () => {
    const a = { b: 1, a: [1, 2, { d: 4, c: 3 }] }
    const b = { a: [1, 2, { c: 3, d: 4 }], b: 1 }
    expect(canonicalJson(a)).toBe(canonicalJson(b))
    expect(configsEqual(config(), config())).toBe(true)
  })

  it('changes the hash when the paper changes', () => {
    const changed = config({ sections: [section({ count: 11 })] })
    expect(configHash(changed)).not.toBe(configHash(config()))
    expect(configHash(config())).toMatch(/^[0-9a-f]{8}$/)
  })

  it('snapshots a version with its hash', () => {
    const snap = snapshotFor(3, 2, config(), '2026-12-01T00:00:00.000Z')
    expect(snap).toMatchObject({ profileId: 3, version: 2, hash: configHash(config()) })
    expect(JSON.parse(snap.configJson).timing.totalMinutes).toBe(30)
  })
})

describe('bundled presets (ARE-001)', () => {
  it('every preset validates and is clearly a proposal', () => {
    for (const preset of EXAM_PROFILE_PRESETS) {
      const violations = validateExamProfile({
        nameEn: preset.nameEn,
        nameAr: preset.nameAr,
        regionTag: preset.regionTag,
        language: preset.language,
        sourceNote: preset.sourceNote,
        config: preset.config,
      })
      expect(violations, preset.id).toEqual([])
      expect(preset.id.startsWith('proposal-')).toBe(true)
      expect(preset.regionTag).toBe('any')
      expect(preset.sourceNote).toContain('not an official exam format')
    }
  })

  it('carries a non-empty Arabic source note on every preset', () => {
    for (const preset of EXAM_PROFILE_PRESETS) {
      expect(preset.sourceNoteAr.trim().length, preset.id).toBeGreaterThan(0)
      // The Arabic note is Arabic, not the English sentence copied across: an
      // Arabic UI must not render English because a field was filled to compile.
      expect(preset.sourceNoteAr, preset.id).not.toBe(preset.sourceNote)
      expect(preset.sourceNoteAr, preset.id).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('keeps preset ids unique and findable', () => {
    const ids = EXAM_PROFILE_PRESETS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(findPreset(ids[0])?.id).toBe(ids[0])
    expect(findPreset('nope')).toBeUndefined()
  })

  it('exposes a disclaimer key rather than a hardcoded sentence', () => {
    expect(PRESET_DISCLAIMER_KEY).toBe('exam.profile.presetDisclaimer')
  })
})
