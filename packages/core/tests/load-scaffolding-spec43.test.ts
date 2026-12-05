/**
 * @file packages/core/tests/load-scaffolding-spec43.test.ts
 * @description Acceptance checks for spec folder 43 (CLO-106, CLO-109, CLO-111 to CLO-114) that the
 * existing engine tests did not state. Each `it` names the acceptance line it pins.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  CALIBRATED_SCAFFOLDING_PROBLEMS,
  WorkedExampleSession,
  foldAnswerText,
} from '../src/scaffolding/worked-example-engine'
import {
  CALIBRATED_FLEXIBILITY_SUITES,
  evaluateCognitiveFlexibility,
} from '../src/flexibility/cognitive-flexibility-engine'
import {
  CANONICAL_MACROCONTEXT_CASES,
  evaluateAnchoredSolution,
  generateAnchoredFSRSDeck,
  simulateAnchoredSensitivity,
  type AnchoredEvaluation,
  ARABIC_CONSTRAINT_KEYWORDS,
} from '../src/anchored/anchored-engine'
import {
  bridgeThresholdToCurriculum,
  computeOscillationIndex,
} from '../src/threshold/threshold-engine'

const evalWith = (ikrs: number) => ({ ikrs }) as AnchoredEvaluation

describe('43 CLO-106 free generation, Stage 4 expertise and Arabic folding', () => {
  const problem = CALIBRATED_SCAFFOLDING_PROBLEMS.raft_leader_election!
  const freeStep = () => problem.steps[0]!
  // The tests below force steps to free generation; put the shared bank back after each one.
  let saved: string
  beforeEach(() => {
    saved = JSON.stringify(problem.steps)
  })
  afterEach(() => {
    problem.steps.splice(0, problem.steps.length, ...JSON.parse(saved))
  })

  it('fails a 5 character free-text answer and passes a 6 character matching one', () => {
    const content = freeStep().content
    const run = (answer: string) => {
      const s = new WorkedExampleSession('raft_leader_election', 4)
      // Force the step to free generation so the substring rule is what is under test.
      const step = s.getCurrentStep()!
      step.correctOptionIndex = undefined
      step.scaffoldOptions = undefined
      step.clozeTarget = undefined
      return s.evaluateCurrentStepAnswer(answer).isCorrect
    }
    const lower = content.toLowerCase()
    expect(run(lower.slice(0, 5))).toBe(false)
    expect(run(lower.slice(0, 6))).toBe(true)
  })

  it('raises expertise by 0.3 when the last Stage 4 step is finished with no miss', () => {
    const s = new WorkedExampleSession('raft_leader_election', 4)
    const before = s.getState().learnerExpertise
    for (const step of problem.steps) {
      const live = s.getCurrentStep()!
      expect(live.stepIndex).toBe(step.stepIndex)
      live.correctOptionIndex = undefined
      live.scaffoldOptions = undefined
      live.clozeTarget = undefined
      expect(s.evaluateCurrentStepAnswer(live.content).isCorrect).toBe(true)
    }
    expect(s.getState().isCompleted).toBe(true)
    expect(s.getState().learnerExpertise).toBeCloseTo(Math.min(2, before + 0.3), 5)
  })

  it('does not raise expertise for a Stage 4 run that had a miss (documented rule)', () => {
    const s = new WorkedExampleSession('raft_leader_election', 4)
    const before = s.getState().learnerExpertise
    s.evaluateCurrentStepAnswer('zzzzzzzz')
    for (let i = 0; i < problem.steps.length; i++) {
      const live = s.getCurrentStep()!
      live.correctOptionIndex = undefined
      live.scaffoldOptions = undefined
      live.clozeTarget = undefined
      s.evaluateCurrentStepAnswer(live.content)
    }
    expect(s.getState().isCompleted).toBe(true)
    expect(s.getState().learnerExpertise).toBe(before)
  })

  it('folds tashkeel, tatweel, alef and ya variants and Arabic-Indic digits', () => {
    expect(foldAnswerText('  الْمُرْشِحُ  ')).toBe(foldAnswerText('المرشح'))
    expect(foldAnswerText('إجماع')).toBe(foldAnswerText('اجماع'))
    expect(foldAnswerText('مستوى')).toBe(foldAnswerText('مستوي'))
    expect(foldAnswerText('جـــمع')).toBe(foldAnswerText('جمع'))
    expect(foldAnswerText('٣')).toBe('3')
    expect(foldAnswerText('Quorum')).toBe('quorum')
  })

  it('marks a cloze answer correct when the learner adds Arabic vowel marks', () => {
    const s = new WorkedExampleSession('raft_leader_election', 2)
    const step = s.getCurrentStep()!
    step.correctOptionIndex = undefined
    step.scaffoldOptions = undefined
    step.clozeTarget = 'إجماع'
    expect(s.evaluateCurrentStepAnswer('اِجْمَاع').isCorrect).toBe(true)
  })
})

describe('43 CLO-109 oscillation index and curriculum bridge', () => {
  const pt = (confidenceScore: number, performanceScore: number) =>
    ({
      confidenceScore,
      performanceScore,
      isMimicryDetected: false,
      timestamp: '2026-12-05T00:00:00Z',
      notes: '',
    }) as never

  it('returns 0.2 for one evaluation and the mean gap change for several', () => {
    expect(computeOscillationIndex([pt(90, 40)])).toBe(0.2)
    // gaps 50 then 10: |10 - 50| / 100 = 0.4
    expect(computeOscillationIndex([pt(90, 40), pt(50, 40)])).toBe(0.4)
  })

  it('changes the bridge with the phase but caps the output at 100', () => {
    const post = bridgeThresholdToCurriculum(
      0.8,
      85,
      'POST_LIMINAL_TRANSFORMED',
      'tc_pointers_memory',
    )
    const osc = bridgeThresholdToCurriculum(0.8, 85, 'LIMINAL_OSCILLATING', 'tc_pointers_memory')
    expect(JSON.stringify(post)).not.toBe(JSON.stringify(osc))
    for (const b of [post, osc]) {
      for (const v of Object.values(b))
        if (typeof v === 'number') expect(v).toBeLessThanOrEqual(100)
    }
  })
})

describe('43 CLO-111 flexibility composite and rigidity', () => {
  const suite = CALIBRATED_FLEXIBILITY_SUITES.distributed_chaos_cascade
  const attempt = (hat: string, lens = 'mechanistic_technical') =>
    ({
      caseId: suite.primaryCase.id,
      selectedHat: hat,
      activeLens: lens,
      studentObservations: 'x',
      identifiedThematicNodeIds: [],
      diagnosedReductiveTrapIds: [],
    }) as never

  it('flags rigidity with PDI 0 for a white-hat-only session', () => {
    const r = evaluateCognitiveFlexibility(suite, [attempt('white_hat'), attempt('white_hat')])
    expect(r.cognitiveRigidityWarning).toBe(true)
    expect(r.perspectiveDispersionIndex).toBe(0)
  })

  it('flags rigidity on an empty attempt list with a low composite', () => {
    const r = evaluateCognitiveFlexibility(suite, [])
    expect(r.cognitiveRigidityWarning).toBe(true)
    expect(r.perspectiveDispersionIndex).toBe(0)
    expect(r.cognitiveFlexibilityScore).toBeLessThanOrEqual(25)
  })

  it('reports Exceptional for six distinct hats with every trap diagnosed', () => {
    const hats = ['white_hat', 'red_hat', 'black_hat', 'yellow_hat', 'green_hat', 'blue_hat']
    const attempts = hats.map((h, i) => ({
      ...(attempt(h) as object),
      identifiedThematicNodeIds: i === 0 ? suite.primaryCase.thematicNodes.map((n) => n.id) : [],
      diagnosedReductiveTrapIds: i === 0 ? suite.primaryCase.reductiveTraps.map((t) => t.id) : [],
    })) as never
    const r = evaluateCognitiveFlexibility(suite, attempts)
    expect(r.cognitiveRigidityWarning).toBe(false)
    expect(r.feedbackSummary).toContain('Exceptional')
  })
})

describe('43 CLO-112 anchored scoring', () => {
  const c = CANONICAL_MACROCONTEXT_CASES[0]!
  const base = () => ({
    caseId: c.id,
    extractedDataValues: Object.fromEntries(
      c.embeddedData.filter((d) => d.isRelevant).map((d) => [d.id, d.value]),
    ),
    subGoalSequence: c.subGoalHierarchy.map((g) => g.id),
    calculatedSubGoalOutputs: Object.fromEntries(
      c.subGoalHierarchy.map((g) => [g.id, g.expectedValue]),
    ),
    finalDecisionChoice: 'delay_departure',
  })

  it('does not give full CPR to a justification made only of constraint keywords', () => {
    const words = c.constraints.flatMap((k) => k.name.split(/\s+/).filter((w) => w.length > 4))
    const stuffed = evaluateAnchoredSolution(c, {
      ...base(),
      decisionJustification: Array(10).fill(words.join(' ')).join(' '),
    })
    const written = evaluateAnchoredSolution(c, {
      ...base(),
      decisionJustification: `We must delay because the ${c.constraints
        .map((k) => k.name)
        .join(
          ' and the ',
        )} cannot both be met if we leave now, so the safe choice is to wait for a better wind and refuel first.`,
    })
    expect(stuffed.cpr).toBeLessThan(100)
    expect(written.cpr).toBe(100)
  })

  it('does not divide by zero for a case without data points or sub-goals', () => {
    const empty = { ...c, embeddedData: [], subGoalHierarchy: [] }
    const r = evaluateAnchoredSolution(empty, { ...base(), decisionJustification: 'x' })
    for (const v of [r.eier, r.sgai, r.cpr, r.ikrs]) expect(Number.isFinite(v)).toBe(true)
  })
})

describe('43 CLO-113 sensitivity simulation', () => {
  const jasper = CANONICAL_MACROCONTEXT_CASES[0]!

  it('reports remaining fuel as 36 minus the computed burn with a numeric fuel margin', () => {
    const sim = simulateAnchoredSensitivity(jasper, 'data-headwind', 30)
    const burn = sim.simulatedOutputs.totalFuelGallons!
    expect(sim.simulatedOutputs.remainingFuelGallons).toBeCloseTo(36 - burn, 1)
    const fuel = sim.constraintImpacts.find((i) => i.constraintId === 'const-fuel-reserve')!
    expect(Number.isFinite(fuel.margin)).toBe(true)
  })

  it('never returns an always-satisfied constraint for the other four cases', () => {
    for (const other of CANONICAL_MACROCONTEXT_CASES.slice(1)) {
      const sim = simulateAnchoredSensitivity(other, other.embeddedData[0]!.id, 10)
      expect(sim.supported).toBe(false)
      expect(sim.constraintImpacts).toEqual([])
      expect(sim.note).toBeTruthy()
    }
  })

  it('flags an unknown parameter instead of silently reporting originalValue 0', () => {
    const sim = simulateAnchoredSensitivity(jasper, 'data-not-a-thing', 5)
    expect(sim.parameterKnown).toBe(false)
    expect(sim.note).toContain('Unknown parameter')
    expect(simulateAnchoredSensitivity(jasper, 'data-headwind', 5).parameterKnown).toBe(true)
  })
})

describe('43 CLO-114 anchored deck', () => {
  const c = CANONICAL_MACROCONTEXT_CASES[0]!

  it('calibrates card one stability and difficulty from IKRS 0 to 100', () => {
    const hi = generateAnchoredFSRSDeck(c, evalWith(100)).cards[0]!.fsrsParameters
    const lo = generateAnchoredFSRSDeck(c, evalWith(0)).cards[0]!.fsrsParameters
    expect(hi).toEqual({ stability: 7.5, difficulty: 4 })
    expect(lo).toEqual({ stability: 3, difficulty: 7 })
  })

  it('has exactly four cards with the documented ids', () => {
    const deck = generateAnchoredFSRSDeck(c, evalWith(50))
    expect(deck.cards.map((k) => k.id)).toEqual(
      [1, 2, 3, 4].map((n) => `anchored-card-${c.id}-${n}`),
    )
  })

  it('never lets the synthesis card difficulty fall below 2.5', () => {
    for (const ikrs of [0, 25, 50, 75, 100]) {
      expect(
        generateAnchoredFSRSDeck(c, evalWith(ikrs)).cards[3]!.fsrsParameters.difficulty,
      ).toBeGreaterThanOrEqual(2.5)
    }
  })

  it('never prints "undefined" on the constraint card', () => {
    for (const k of CANONICAL_MACROCONTEXT_CASES) {
      const withoutBounds = {
        ...k,
        constraints: k.constraints.map((x) => ({
          ...x,
          minSafeValue: undefined,
          maxSafeValue: undefined,
        })),
      }
      const back = generateAnchoredFSRSDeck(withoutBounds, evalWith(50)).cards[2]!.back
      expect(back).not.toContain('undefined')
    }
  })
})

describe('43 CLO-112 Arabic constraint keywords', () => {
  const key = (c: (typeof CANONICAL_MACROCONTEXT_CASES)[number]) => ({
    caseId: c.id,
    extractedDataValues: {},
    subGoalSequence: [],
    calculatedSubGoalOutputs: {},
    finalDecisionChoice: 'delay_departure',
  })

  it('scores an Arabic justification that names every constraint like its English twin', () => {
    const c = CANONICAL_MACROCONTEXT_CASES[0]!
    const en = evaluateAnchoredSolution(c, {
      ...key(c),
      decisionJustification:
        'We should delay because the minimum touchdown reserve fuel and the sunset landing deadline cannot both be met with this headwind, so waiting for calmer air and a full refuel is the safer choice for everyone aboard the aircraft today.',
    })
    const ar = evaluateAnchoredSolution(c, {
      ...key(c),
      decisionJustification:
        'يجب تأجيل الإقلاع لأن الوقود الاحتياطي عند الهبوط وموعد غروب الشمس لا يمكن تحقيقهما معا مع هذه الرياح المعاكسة، لذلك الانتظار هو الخيار الأكثر أمانا اليوم.',
    })
    expect(ar.cpr).toBe(en.cpr)
    expect(ar.cpr).toBe(100)
  })

  it('matches through tashkeel and alef variants', () => {
    const c = CANONICAL_MACROCONTEXT_CASES[0]!
    const r = evaluateAnchoredSolution(c, {
      ...key(c),
      decisionJustification: 'الْوَقُودُ وَالْغُرُوبُ',
    })
    expect(r.cpr).toBeGreaterThanOrEqual(60)
  })

  it('does not credit an Arabic text that names neither constraint', () => {
    const c = CANONICAL_MACROCONTEXT_CASES[0]!
    const r = evaluateAnchoredSolution(c, {
      ...key(c),
      decisionJustification: 'نص عام لا يذكر أي قيد على الإطلاق في هذه الحالة',
    })
    expect(r.cpr).toBeLessThan(60)
  })

  it('has a keyword list for every shipped constraint', () => {
    const ids = CANONICAL_MACROCONTEXT_CASES.flatMap((k) => k.constraints.map((x) => x.id))
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) expect(ARABIC_CONSTRAINT_KEYWORDS[id]?.length ?? 0).toBeGreaterThan(0)
  })
})
