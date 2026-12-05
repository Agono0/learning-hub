/** Suite validation for the analogy and apprenticeship banks (spec 39.08 APT-803). */
import { describe, expect, it } from 'vitest'
import {
  CALIBRATED_ANALOGICAL_SUITES,
  type AnalogicalTransferSuite,
} from '../src/analogy/structure-mapping-engine'
import { CALIBRATED_APPRENTICESHIP_SUITES } from '../src/apprenticeship/content'
import type { CognitiveApprenticeshipSuite } from '../src/apprenticeship/cognitive-apprenticeship-engine'
import {
  validateAnalogySuite,
  validateApprenticeshipSuite,
  validateShippedSuites,
} from '../src/apprenticeship/suite-validation'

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
