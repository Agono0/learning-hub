/**
 * Exam simulator assembly preconditions and report (spec 24/03 ARE-020,
 * ARE-021). Pure. Failure codes are stable; the report sentences are plain
 * English here and become catalog strings in the UI layer.
 */
import { assembleSection, type AssemblyResult, type PoolCard, type SectionSpec } from './assemble'

export type AssemblyFailureCode =
  'no_sources' | 'no_sections' | 'zero_questions' | 'mix_empties_pool' | 'pool_too_small'

export interface AssemblyFailure {
  code: AssemblyFailureCode
  sectionId?: string
  detail: string
}

export interface PlannedSection {
  id: string
  spec: SectionSpec
}

export interface PlanOptions {
  /** `scale` shrinks a section to the cards that exist (with a note); `refuse` fails. Default refuse. */
  smallPool?: 'scale' | 'refuse'
  /** Number of source decks or topics chosen. */
  sourceCount: number
}

export interface PlanCheck {
  ok: boolean
  failures: AssemblyFailure[]
  /** Section id to the question count it will actually get (only when scaling). */
  scaledCounts: Record<string, number>
}

/** Check that a request can produce a paper at all; every failure is named. */
export function checkAssemblyPlan(
  pool: readonly PoolCard[],
  sections: readonly PlannedSection[],
  opts: PlanOptions,
): PlanCheck {
  const failures: AssemblyFailure[] = []
  const scaledCounts: Record<string, number> = {}
  if (opts.sourceCount < 1) {
    failures.push({ code: 'no_sources', detail: 'Choose at least one source deck or topic.' })
  }
  if (sections.length === 0) {
    failures.push({ code: 'no_sections', detail: 'The profile has no sections.' })
  }
  for (const s of sections) {
    if (!Number.isInteger(s.spec.count) || s.spec.count < 1) {
      failures.push({
        code: 'zero_questions',
        sectionId: s.id,
        detail: 'A section needs at least one question.',
      })
      continue
    }
    const types = new Set(s.spec.mix.filter((m) => m.weight > 0).map((m) => m.type))
    const usable = pool.filter((c) => types.has(c.type)).length
    if (pool.length > 0 && usable === 0) {
      failures.push({
        code: 'mix_empties_pool',
        sectionId: s.id,
        detail: `No cards of the allowed types (${[...types].join(', ') || 'none'}) are in the pool.`,
      })
    } else if (usable < s.spec.count) {
      if (opts.smallPool === 'scale' && usable > 0) scaledCounts[s.id] = usable
      else {
        failures.push({
          code: 'pool_too_small',
          sectionId: s.id,
          detail: `Needs ${s.spec.count} cards, ${usable} available.`,
        })
      }
    }
  }
  return { ok: failures.length === 0, failures, scaledCounts }
}

export interface SectionReport {
  sectionId: string
  asked: number
  drawn: number
  perType: Record<string, number>
  deviations: string[]
}

export interface AssemblyReport {
  seed: number
  sections: SectionReport[]
  clean: boolean
  summary: string
}

/** Assemble every section (cards never repeat across sections) and report the result. */
export function assemblePaper(
  pool: readonly PoolCard[],
  sections: readonly PlannedSection[],
  seed: number,
  opts: PlanOptions,
): { check: PlanCheck; results: Record<string, AssemblyResult>; report: AssemblyReport } {
  const check = checkAssemblyPlan(pool, sections, opts)
  const results: Record<string, AssemblyResult> = {}
  const reports: SectionReport[] = []
  if (check.ok) {
    let left = [...pool]
    sections.forEach((s, i) => {
      const count = check.scaledCounts[s.id] ?? s.spec.count
      const r = assembleSection(left, { ...s.spec, count }, seed + i)
      results[s.id] = r
      const taken = new Set(r.cardIds)
      left = left.filter((c) => !taken.has(c.id))
      const deviations: string[] = []
      if (count < s.spec.count) {
        deviations.push(
          `Scaled down from ${s.spec.count} to ${count} questions because the pool is small.`,
        )
      }
      for (const [type, n] of Object.entries(r.deficits)) {
        deviations.push(`Short by ${n} ${type} questions; other types filled the gap.`)
      }
      reports.push({
        sectionId: s.id,
        asked: s.spec.count,
        drawn: r.cardIds.length,
        perType: r.perType,
        deviations,
      })
    })
  }
  const clean = reports.every((r) => r.deviations.length === 0)
  return {
    check,
    results,
    report: {
      seed,
      sections: reports,
      clean,
      summary: clean
        ? 'Assembled exactly as the profile asks.'
        : 'Assembled with changes, listed per section.',
    },
  }
}
