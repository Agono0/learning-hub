/**
 * Suite validation for the analogy and apprenticeship banks (spec 39.08 APT-803).
 *
 * Both banks are hand-written constants, and nothing checked their cross-references: an
 * apprenticeship prompt could name a trace step that does not exist (the engine then silently
 * falls back to the first trace), an option could name a principle that does not exist, and a
 * principle no option reaches could never be extracted. An analogy suite could align a base
 * entity that is not in any base analog, or a target entity that is not in the target problem.
 *
 * These are pure checks over content, so they live here, beside the only thing that asks the
 * question. They were briefly a module under src/apprenticeship (added by #2630); production has
 * nothing useful to do with the answer - a route that called them would always get an empty list,
 * because the suites are static data - so they moved into this test rather than being wired to a
 * surface, and check:callers stopped reporting a module with no reader.
 *
 * They never throw: they return the issues found.
 */
import { describe, expect, it } from 'vitest'
import {
  CALIBRATED_ANALOGICAL_SUITES,
  type AnalogicalTransferSuite,
} from '../src/analogy/structure-mapping-engine'
import { CALIBRATED_APPRENTICESHIP_SUITES } from '../src/apprenticeship/content'
import type { CognitiveApprenticeshipSuite } from '../src/apprenticeship/cognitive-apprenticeship-engine'

type SuiteIssueCode =
  | 'dangling_trace_step'
  | 'dangling_principle'
  | 'unreachable_principle'
  | 'duplicate_principle'
  | 'dangling_alignment_base'
  | 'dangling_alignment_target'
  | 'empty_alignments'

interface SuiteValidationIssue {
  /** The suite the issue was found in. */
  suiteId: string
  code: SuiteIssueCode
  /** What is wrong, naming the id that could not be resolved. */
  message: string
}

/** Checks every cross-reference an apprenticeship suite's prompts make. */
function validateApprenticeshipSuite(
  suite: CognitiveApprenticeshipSuite,
): SuiteValidationIssue[] {
  const issues: SuiteValidationIssue[] = []
  const traceIds = new Set(suite.traces.map((t) => t.id))
  const principleIds = new Set<string>()
  const reachedPrinciples = new Set<string>()

  for (const principle of suite.principles) {
    if (principleIds.has(principle.id)) {
      issues.push({
        suiteId: suite.id,
        code: 'duplicate_principle',
        message: `principle ${principle.id} is declared twice`,
      })
    }
    principleIds.add(principle.id)
  }

  for (const prompt of suite.prompts) {
    if (!traceIds.has(prompt.traceStepId)) {
      issues.push({
        suiteId: suite.id,
        code: 'dangling_trace_step',
        message: `prompt ${prompt.id} names trace step ${prompt.traceStepId}, which the suite does not have`,
      })
    }
    for (const option of prompt.options) {
      if (option.principleId === undefined) continue
      if (!principleIds.has(option.principleId)) {
        issues.push({
          suiteId: suite.id,
          code: 'dangling_principle',
          message: `option ${option.id} on prompt ${prompt.id} names principle ${option.principleId}, which the suite does not have`,
        })
        continue
      }
      reachedPrinciples.add(option.principleId)
    }
  }

  for (const principle of suite.principles) {
    if (!reachedPrinciples.has(principle.id)) {
      issues.push({
        suiteId: suite.id,
        code: 'unreachable_principle',
        message: `principle ${principle.id} has no articulation option, so a learner can never extract it`,
      })
    }
  }

  return issues
}

/** Checks that every alignment an analogy suite declares resolves inside that suite. */
function validateAnalogySuite(suite: AnalogicalTransferSuite): SuiteValidationIssue[] {
  const issues: SuiteValidationIssue[] = []
  const baseEntityIds = new Set(suite.baseAnalogs.flatMap((b) => b.entities.map((e) => e.id)))
  const targetEntityIds = new Set(suite.targetProblem.entities.map((e) => e.id))
  const alignments = Object.entries(suite.keyRelationalAlignments)

  if (alignments.length === 0) {
    issues.push({
      suiteId: suite.suiteId,
      code: 'empty_alignments',
      message: 'the suite declares no key relational alignments, so nothing can be scored',
    })
  }

  for (const [baseId, targetId] of alignments) {
    if (!baseEntityIds.has(baseId)) {
      issues.push({
        suiteId: suite.suiteId,
        code: 'dangling_alignment_base',
        message: `alignment names base entity ${baseId}, which no base analog has`,
      })
    }
    if (!targetEntityIds.has(targetId)) {
      issues.push({
        suiteId: suite.suiteId,
        code: 'dangling_alignment_target',
        message: `alignment names target entity ${targetId}, which the target problem does not have`,
      })
    }
  }

  return issues
}

/** Every issue in every shipped suite. Empty means the banks are internally consistent. */
function validateShippedSuites(): SuiteValidationIssue[] {
  return [
    ...Object.values(CALIBRATED_APPRENTICESHIP_SUITES).flatMap(validateApprenticeshipSuite),
    ...Object.values(CALIBRATED_ANALOGICAL_SUITES).flatMap(validateAnalogySuite),
  ]
}

const apprenticeshipBase = Object.values(CALIBRATED_APPRENTICESHIP_SUITES)[0]
const analogyBase = Object.values(CALIBRATED_ANALOGICAL_SUITES)[0]

describe('validateApprenticeshipSuite', () => {
  it('reports a prompt that names a trace step the suite does not have', () => {
    const broken: CognitiveApprenticeshipSuite = {
      ...apprenticeshipBase,
      id: 'broken-trace',
      prompts: [
        {
          ...apprenticeshipBase.prompts[0],
          id: 'p-missing-trace',
          traceStepId: 'trace-that-does-not-exist',
        },
      ],
    }
    const issues = validateApprenticeshipSuite(broken)
    expect(issues.map((i) => i.code)).toContain('dangling_trace_step')
    expect(issues.find((i) => i.code === 'dangling_trace_step')?.message).toContain(
      'trace-that-does-not-exist',
    )
  })

  it('reports an option that names a principle the suite does not have', () => {
    const broken: CognitiveApprenticeshipSuite = {
      ...apprenticeshipBase,
      id: 'broken-principle',
      prompts: [
        {
          ...apprenticeshipBase.prompts[0],
          options: [
            { ...apprenticeshipBase.prompts[0].options[0], principleId: 'no-such-principle' },
          ],
        },
      ],
    }
    expect(validateApprenticeshipSuite(broken).map((i) => i.code)).toContain('dangling_principle')
  })

  it('reports a principle no option can reach, so it can never be extracted', () => {
    const broken: CognitiveApprenticeshipSuite = {
      ...apprenticeshipBase,
      id: 'unreachable',
      prompts: apprenticeshipBase.prompts.map((p) => ({
        ...p,
        options: p.options.map((o) => ({ ...o, principleId: undefined })),
      })),
    }
    const codes = validateApprenticeshipSuite(broken).map((i) => i.code)
    expect(codes.filter((c) => c === 'unreachable_principle').length).toBe(
      apprenticeshipBase.principles.length,
    )
  })
})

describe('validateAnalogySuite', () => {
  it('reports an alignment that resolves on neither side of the suite', () => {
    const broken: AnalogicalTransferSuite = {
      ...analogyBase,
      suiteId: 'broken-alignment',
      keyRelationalAlignments: { 'no-such-base': 'no-such-target' },
    }
    const codes = validateAnalogySuite(broken).map((i) => i.code)
    expect(codes).toContain('dangling_alignment_base')
    expect(codes).toContain('dangling_alignment_target')
  })

  it('reports a suite with no alignments at all', () => {
    const broken: AnalogicalTransferSuite = {
      ...analogyBase,
      suiteId: 'no-alignments',
      keyRelationalAlignments: {},
    }
    expect(validateAnalogySuite(broken).map((i) => i.code)).toEqual(['empty_alignments'])
  })
})

describe('the shipped banks', () => {
  it('every shipped suite is internally consistent', () => {
    expect(validateShippedSuites()).toEqual([])
  })

  it('validates more than one suite on each side, so the test is not vacuous', () => {
    expect(Object.keys(CALIBRATED_APPRENTICESHIP_SUITES).length).toBeGreaterThan(1)
    expect(Object.keys(CALIBRATED_ANALOGICAL_SUITES).length).toBeGreaterThan(1)
  })
})
