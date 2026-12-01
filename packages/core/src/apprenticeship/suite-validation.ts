/**
 * Suite validation for the analogy and apprenticeship studios (spec 39.08 APT-803).
 *
 * Both banks are hand-written constants, and nothing checked their cross-references: an
 * apprenticeship prompt could name a trace step that does not exist (the engine then silently
 * falls back to the first trace), an option could name a principle that does not exist, and a
 * principle no option reaches could never be extracted. An analogy suite could align a base
 * entity that is not in any base analog, or a target entity that is not in the target problem.
 *
 * These are pure checks over content, so they run in a unit test over every shipped suite and can
 * run in an authoring tool later. They never throw: they return the issues found.
 */
import {
  CALIBRATED_ANALOGICAL_SUITES,
  type AnalogicalTransferSuite,
} from '../analogy/structure-mapping-engine'
import type { CognitiveApprenticeshipSuite } from './cognitive-apprenticeship-engine'
import { CALIBRATED_APPRENTICESHIP_SUITES } from './content'

export type SuiteIssueCode =
  | 'dangling_trace_step'
  | 'dangling_principle'
  | 'unreachable_principle'
  | 'duplicate_principle'
  | 'dangling_alignment_base'
  | 'dangling_alignment_target'
  | 'empty_alignments'

export interface SuiteValidationIssue {
  /** The suite the issue was found in. */
  suiteId: string
  code: SuiteIssueCode
  /** What is wrong, naming the id that could not be resolved. */
  message: string
}

/** Checks every cross-reference an apprenticeship suite's prompts make. */
export function validateApprenticeshipSuite(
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
export function validateAnalogySuite(suite: AnalogicalTransferSuite): SuiteValidationIssue[] {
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
export function validateShippedSuites(): SuiteValidationIssue[] {
  return [
    ...Object.values(CALIBRATED_APPRENTICESHIP_SUITES).flatMap(validateApprenticeshipSuite),
    ...Object.values(CALIBRATED_ANALOGICAL_SUITES).flatMap(validateAnalogySuite),
  ]
}
