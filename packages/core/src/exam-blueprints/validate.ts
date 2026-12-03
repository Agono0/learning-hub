/**
 * Blueprint validation (spec 24/22 ARE-227).
 *
 * One engine, three callers: a blueprint being edited, an exam being built from
 * a blueprint, and a manually built exam (rule 4, ARE-188 shares the engine).
 * That is why it takes a config rather than a blueprint id.
 *
 * The structure rules are not re-implemented here. A blueprint has to apply to
 * a profile, so it is judged by the profile's own validator (ARE-001 to ARE-006)
 * and its violations are carried through with the section they belong to. This
 * module adds only what a blueprint adds on top: whether the corpus can supply
 * each section, and the one warning the spec asks for.
 *
 * Errors block publish; warnings never do (rule 2).
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamQuestionType } from '../exam-corpus'
import { validateExamProfile, type ExamProfileViolationCode } from '../exam-profiles'
import type { ExamProfileConfig, ExamSection } from '../exam-profiles'

export type ExamBlueprintIssueSeverity = 'error' | 'warning'

/**
 * The profile's own rule codes, plus the two rules that only a blueprint has:
 * enough questions in the corpus, and a section that is far heavier than its
 * neighbours.
 */
export type ExamBlueprintIssueCode =
  ExamProfileViolationCode | 'section_questions_short' | 'section_share_outlier'

export interface ExamBlueprintIssue {
  code: ExamBlueprintIssueCode
  severity: ExamBlueprintIssueSeverity
  /** Dotted path into the config, e.g. `config.sections[1].count`. */
  path: string
  /** The section the issue names, when it belongs to one (rule 1). */
  sectionId?: string
  messageKey: string
  params?: Record<string, number | string>
}

export interface ExamBlueprintValidationOptions {
  /**
   * How many questions of each type the corpus can supply. When omitted the
   * availability rule is skipped, which is what an empty new blueprint needs.
   */
  available?: Partial<Record<ExamQuestionType, number>>
}

/** The count a section needs at most: a range is judged at its upper bound. */
export function resolvedSectionCount(section: ExamSection): number {
  return typeof section.count === 'number' ? section.count : section.count.max
}

/** The section id a profile violation belongs to, when its path names one. */
function sectionIdOf(path: string, config: ExamProfileConfig): string | undefined {
  const match = /sections\[(\d+)\]/.exec(path)
  if (!match) return undefined
  const index = Number(match[1])
  return config.sections[index]?.id
}

/**
 * Validate a structure before publish. Errors block; warnings never do.
 * The profile rules come through as errors because a blueprint that breaks one
 * cannot be applied to a profile at all.
 */
export function validateExamBlueprint(
  config: ExamProfileConfig,
  options: ExamBlueprintValidationOptions = {},
): ExamBlueprintIssue[] {
  const out: ExamBlueprintIssue[] = []

  const profileViolations = validateExamProfile({
    // Names are the blueprint's own fields, so the profile's name rule is not
    // the blueprint's business; these placeholders keep it quiet.
    nameEn: 'blueprint',
    nameAr: 'مخطط',
    regionTag: 'any',
    language: 'ar',
    sourceNote: '',
    config,
  })
  for (const violation of profileViolations) {
    out.push({
      code: violation.code,
      severity: 'error',
      path: violation.path,
      sectionId: sectionIdOf(violation.path, config),
      messageKey: `exam.blueprint.${violation.code}`,
      params: violation.params,
    })
  }

  // What a blueprint adds: can the corpus actually supply each section?
  if (options.available) {
    config.sections.forEach((section, index) => {
      const weighted = section.mix.filter((entry) => entry.weight > 0)
      // `MixEntry.type` is a plain string; the caller's map is keyed by the
      // question types the corpus knows, so the cast joins the two.
      const supply = weighted.reduce(
        (sum, entry) => sum + (options.available?.[entry.type as ExamQuestionType] ?? 0),
        0,
      )
      const needed = resolvedSectionCount(section)
      if (supply < needed) {
        out.push({
          code: 'section_questions_short',
          severity: 'error',
          path: `config.sections[${index}].count`,
          sectionId: section.id,
          messageKey: 'exam.blueprint.section_questions_short',
          params: { needed, available: supply },
        })
      }
    })
  }

  // Warning only: one section far heavier than the rest is worth a look, never
  // a block (rule 2).
  if (config.sections.length > 1) {
    const counts = config.sections.map(resolvedSectionCount)
    const sorted = [...counts].sort((a, b) => a - b)
    // Lower median, so two sections compare against the smaller one instead of
    // against the larger one and hiding a lopsided paper.
    const median = sorted[Math.floor((sorted.length - 1) / 2)] ?? 0
    if (median > 0) {
      config.sections.forEach((section, index) => {
        const count = resolvedSectionCount(section)
        if (count > median * 2) {
          out.push({
            code: 'section_share_outlier',
            severity: 'warning',
            path: `config.sections[${index}].count`,
            sectionId: section.id,
            messageKey: 'exam.blueprint.section_share_outlier',
            params: { count, median },
          })
        }
      })
    }
  }

  return out.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1))
}

/** True when nothing blocks publish: no `error` issues at all. */
export function blueprintCanPublish(issues: readonly ExamBlueprintIssue[]): boolean {
  return !issues.some((i) => i.severity === 'error')
}
