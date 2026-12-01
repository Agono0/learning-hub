/**
 * Applying a blueprint (spec 24/22 ARE-222 rules 1 and 4).
 *
 * Applying produces structure and nothing else: a deep copy of the blueprint's
 * config, with no questions and no reference back to the blueprint. That is why
 * editing a blueprint afterwards cannot change an exam built from it (rule 4),
 * and why the copy is deep: a shared array would let one exam's edit reach
 * another's paper.
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamProfileConfig } from '../exam-profiles'
import type { ExamBlueprintApplication, ExamBlueprintDraft } from './types'

/** Deep-copy the structure a blueprint holds, with zero questions. */
export function applyExamBlueprint(blueprint: ExamBlueprintDraft): ExamBlueprintApplication {
  return { config: cloneConfig(blueprint.config), questions: [] }
}

/**
 * A structural copy of a profile config. Written out rather than `structuredClone`
 * so the shape is visible here and a new config field fails to compile until it
 * is copied too.
 */
export function cloneConfig(config: ExamProfileConfig): ExamProfileConfig {
  return {
    timing: { ...config.timing },
    scoring: {
      ...config.scoring,
      sectionWeights: config.scoring.sectionWeights ? { ...config.scoring.sectionWeights } : null,
      bands: config.scoring.bands.map((band) => ({ ...band })),
    },
    sections: config.sections.map((section) => ({
      ...section,
      count: typeof section.count === 'number' ? section.count : { ...section.count },
      mix: section.mix.map((entry) => ({ ...entry })),
    })),
    ...(config.offlineAllowed === undefined ? {} : { offlineAllowed: config.offlineAllowed }),
  }
}
