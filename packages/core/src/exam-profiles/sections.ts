/**
 * Profile to assembly bridge (spec 24/02 ARE-010 mix, 24/03 ARE-020 to ARE-026).
 *
 * The profile describes the paper the learner wants; this module turns that
 * description into the shapes the existing pure assembly and timing code takes
 * (`exam-sim/plan.ts`, `exam-sim/timing.ts`). The resolved counts and the
 * section order are returned so the sitting can store exactly what was used.
 */
import type { PlannedSection } from '../exam-sim/plan'
import type { ExamProfileConfig, ExamSection, SectionCount } from './types'

/** Resolve a section's count, picking inside a range with the sitting's seeded generator. */
export function resolveSectionCount(count: SectionCount, rand: () => number): number {
  if (typeof count === 'number') return count
  const span = count.max - count.min + 1
  return count.min + Math.floor(rand() * span)
}

/** Planned sections with their counts resolved, ready for `assemblePaper`. */
export function sectionSpecs(
  config: ExamProfileConfig,
  rand: () => number,
): PlannedSection[] {
  return config.sections.map((section) => ({
    id: section.id,
    spec: {
      count: resolveSectionCount(section.count, rand),
      mix: section.mix,
    },
  }))
}

/**
 * The order sections are presented in for one sitting. With
 * `randomSectionOrder` off it is the profile order; on, it is a seeded
 * shuffle, and the caller stores the result so a resumed sitting matches.
 */
export function sectionOrder(
  config: ExamProfileConfig,
  rand: () => number,
): string[] {
  const ids = config.sections.map((s) => s.id)
  if (!config.timing.randomSectionOrder) return ids
  const out = [...ids]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const a = out[i]
    out[i] = out[j]
    out[j] = a
  }
  return out
}

export interface SectionClock {
  id: string
  /** Own clock in minutes, or null when the section draws from the shared clock. */
  minutes: number | null
  /** Whether answers lock when the learner leaves this section. */
  lockOnLeave: boolean
}

export interface TimingPlan {
  totalMinutes: number
  allowPause: boolean
  /** Per section, in profile order, with the effective clock rule (ARE-003 rules 2 and 3). */
  clocks: SectionClock[]
  /** True when every section has its own clock, so the total is only a cap. */
  allSectionsTimed: boolean
}

/** How each section is timed, from the profile's timing block. */
export function timingPlan(config: ExamProfileConfig): TimingPlan {
  const clocks = config.sections.map((s) => ({
    id: s.id,
    minutes: s.minutes,
    lockOnLeave: s.lockOnLeave,
  }))
  return {
    totalMinutes: config.timing.totalMinutes,
    allowPause: config.timing.allowPause,
    clocks,
    allSectionsTimed: clocks.length > 0 && clocks.every((c) => c.minutes !== null),
  }
}

/** Section by id, or undefined when the profile changed under a stored sitting. */
export function findSection(config: ExamProfileConfig, id: string): ExamSection | undefined {
  return config.sections.find((s) => s.id === id)
}
