/**
 * Exam profile health check (spec 24/02 ARE-017). Runs dry assemblies with
 * different seeds and reports per-section fill. Pure: no attempt rows, no
 * study state.
 */
import { assembleSection, type PoolCard, type SectionSpec } from './assemble'

export interface HealthSection {
  name: string
  spec: SectionSpec
}

export interface SectionHealth {
  name: string
  wanted: number
  /** Worst fill across the dry runs, 0 to 1. */
  worstFill: number
  flagged: boolean
  /** Types that were short in the worst run, with how many cards are missing. */
  missingTypes: Record<string, number>
  /** One plain line saying what to fix, or null when the section is fine. */
  hint: string | null
}

export const HEALTH_FILL_THRESHOLD = 0.9
export const HEALTH_DEFAULT_RUNS = 10

export function profileHealth(
  sections: readonly HealthSection[],
  pool: readonly PoolCard[],
  runs: number = HEALTH_DEFAULT_RUNS,
): SectionHealth[] {
  const n = Number.isInteger(runs) && runs > 0 ? Math.min(runs, 100) : HEALTH_DEFAULT_RUNS
  return sections.map(({ name, spec }) => {
    const wanted = Math.max(0, Math.floor(spec.count))
    let worstFill = 1
    let missing: Record<string, number> = {}
    if (wanted === 0) {
      return {
        name,
        wanted,
        worstFill: 0,
        flagged: true,
        missingTypes: {},
        hint: 'This section asks for 0 questions.',
      }
    }
    for (let seed = 1; seed <= n; seed++) {
      const r = assembleSection(pool, spec, seed)
      const fill = (wanted - r.unfilled) / wanted
      if (fill < worstFill) {
        worstFill = fill
        missing = { ...r.deficits }
      }
    }
    const flagged = worstFill < HEALTH_FILL_THRESHOLD
    const names = Object.entries(missing)
      .filter(([, c]) => c > 0)
      .map(([t, c]) => `${c} more ${t}`)
    const hint = flagged
      ? names.length > 0
        ? `Add ${names.join(', ')} to the pool.`
        : 'Add more cards that this section allows.'
      : null
    return { name, wanted, worstFill, flagged, missingTypes: missing, hint }
  })
}
