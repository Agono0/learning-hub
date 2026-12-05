/**
 * Bundled starting points for exam profiles (spec 24/01 ARE-001).
 *
 * These are deliberately generic. No preset reproduces any exam board's real
 * format, and none claims to: the numbers are placeholders chosen to make a
 * working paper, and the user edits them. That is why every preset says so in
 * its `sourceNote` and why the ids are `proposal-*` rather than a region name.
 *
 * A profile's `regionTag` stays free text (ARE-001 rule 1); these presets use
 * `any` so nothing here is read as a regional claim.
 *
 * Every section admits `basic` alongside whatever it prefers. `basic` is the one
 * card type every studio in this app writes (the composer, the dual-coding, Feynman,
 * interleaving and skills studios all insert `type: 'basic'`), so a section that
 * admitted only `mcq`, `typein` or `cloze` could not be filled from a deck a learner
 * built here: assembly refused the whole paper with `mix_empties_pool` and no offline
 * pack could be downloaded at all (#3088). The specialised type keeps the larger
 * weight, so a deck that has those cards still gets the paper the preset describes,
 * and a deck of Q&A cards gets a scaled paper instead of a 409.
 */
import type { ExamProfilePreset } from './types'

/** Catalog key for the one-line disclaimer shown next to every preset. */
export const PRESET_DISCLAIMER_KEY = 'exam.profile.presetDisclaimer'

const sourceNote =
  'Editable starting point, not an official exam format. Check the exam board’s current published rules before relying on these numbers.'

/** The same sentence in Arabic; the preset picker shows this one in an Arabic UI. */
const sourceNoteAr =
  'نقطة بداية قابلة للتعديل، وليست صيغة امتحان رسمية. تحقّق من قواعد مجلس الامتحان المنشورة حاليًا قبل الاعتماد على هذه الأرقام.'

/** Main's longer note for the two papers marked all or nothing, since credit per part is not offered yet. */
const sourceNoteAllOrNothing =
  'Editable starting point, not an official exam format. Credit per part is not offered yet, so this paper is marked all or nothing. Check the exam board’s current published rules before relying on these numbers.'

/** The same sentences in Arabic. */
const sourceNoteAllOrNothingAr =
  'نقطة بداية قابلة للتعديل، وليست صيغة امتحان رسمية. الدرجة الجزئية لكل جزء غير متاحة بعد، لذا تُصحَّح هذه الورقة بالكل أو لا شيء. تحقّق من قواعد مجلس الامتحان المنشورة حاليًا قبل الاعتماد على هذه الأرقام.'

const passBands = [
  { nameEn: 'Below', nameAr: 'أقل من المستوى', from: 0, to: 0.5 },
  { nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 0.75 },
  { nameEn: 'Distinction', nameAr: 'امتياز', from: 0.75, to: 1 },
]

export const EXAM_PROFILE_PRESETS: readonly ExamProfilePreset[] = [
  {
    id: 'proposal-arabic-mcq',
    nameEn: 'Arabic multiple-choice paper',
    nameAr: 'ورقة اختيار من متعدد بالعربية',
    regionTag: 'any',
    language: 'ar',
    sourceNote,
    sourceNoteAr,
    config: {
      timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: null,
        bands: [],
      },
      sections: [
        {
          id: 'mcq',
          nameEn: 'Multiple choice',
          nameAr: 'اختيار من متعدد',
          count: 20,
          minutes: null,
          mix: [
            { type: 'mcq', weight: 3 },
            { type: 'basic', weight: 1 },
          ],
          lockOnLeave: false,
        },
      ],
    },
  },
  {
    id: 'proposal-arabic-mixed-negative',
    nameEn: 'Mixed paper with negative marking',
    nameAr: 'ورقة مختلطة بخصم على الخطأ',
    regionTag: 'any',
    language: 'ar',
    sourceNote: sourceNoteAllOrNothing,
    sourceNoteAr: sourceNoteAllOrNothingAr,
    config: {
      timing: { totalMinutes: 45, allowPause: false, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0.25,
        partialCredit: 'none',
        sectionWeights: { choice: 0.6, written: 0.4 },
        passFraction: 0.5,
        bands: passBands,
      },
      sections: [
        {
          id: 'choice',
          nameEn: 'Multiple choice',
          nameAr: 'اختيار من متعدد',
          count: 15,
          minutes: null,
          mix: [
            { type: 'mcq', weight: 3 },
            { type: 'basic', weight: 1 },
          ],
          lockOnLeave: false,
        },
        {
          id: 'written',
          nameEn: 'Short typed answers',
          nameAr: 'إجابات قصيرة مكتوبة',
          count: 5,
          minutes: null,
          mix: [
            { type: 'typein', weight: 3 },
            { type: 'basic', weight: 1 },
          ],
          lockOnLeave: true,
        },
      ],
    },
  },
  {
    id: 'proposal-timed-sections',
    nameEn: 'Two sections, each with its own clock',
    nameAr: 'قسمان لكل منهما وقته',
    regionTag: 'any',
    language: 'ar',
    sourceNote,
    sourceNoteAr,
    config: {
      timing: { totalMinutes: 45, allowPause: false, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: 0.6,
        bands: passBands,
      },
      sections: [
        {
          id: 'first',
          nameEn: 'First section',
          nameAr: 'القسم الأول',
          count: { min: 10, max: 12 },
          minutes: 20,
          mix: [
            { type: 'mcq', weight: 3 },
            { type: 'cloze', weight: 1 },
            { type: 'basic', weight: 1 },
          ],
          lockOnLeave: true,
        },
        {
          id: 'second',
          nameEn: 'Second section',
          nameAr: 'القسم الثاني',
          count: 10,
          minutes: 25,
          mix: [
            { type: 'typein', weight: 3 },
            { type: 'basic', weight: 1 },
          ],
          lockOnLeave: true,
        },
      ],
    },
  },
  {
    id: 'proposal-typed-answers',
    nameEn: 'Typed-answer paper',
    nameAr: 'ورقة إجابات مكتوبة',
    regionTag: 'any',
    language: 'ar',
    sourceNote: sourceNoteAllOrNothing,
    sourceNoteAr: sourceNoteAllOrNothingAr,
    config: {
      timing: { totalMinutes: 20, allowPause: true, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 2,
        negativeFraction: 0,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: null,
        bands: [],
      },
      sections: [
        {
          id: 'typed',
          nameEn: 'Typed answers',
          nameAr: 'إجابات مكتوبة',
          count: 10,
          minutes: null,
          mix: [
            { type: 'typein', weight: 3 },
            { type: 'basic', weight: 1 },
          ],
          lockOnLeave: false,
        },
      ],
    },
  },
  {
    id: 'proposal-quick-practice',
    nameEn: 'Quick practice sitting',
    nameAr: 'جلسة تدريب سريعة',
    regionTag: 'any',
    language: 'ar',
    sourceNote,
    sourceNoteAr,
    config: {
      timing: { totalMinutes: 10, allowPause: true, randomSectionOrder: true },
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: null,
        bands: [],
      },
      sections: [
        {
          id: 'mixed',
          nameEn: 'Mixed questions',
          nameAr: 'أسئلة متنوعة',
          count: 10,
          minutes: null,
          mix: [
            { type: 'mcq', weight: 2 },
            { type: 'basic', weight: 1 },
            { type: 'cloze', weight: 1 },
          ],
          lockOnLeave: false,
        },
      ],
    },
  },
]

/** The preset with this id, or undefined for an unknown id. */
export function findPreset(id: string): ExamProfilePreset | undefined {
  return EXAM_PROFILE_PRESETS.find((p) => p.id === id)
}
