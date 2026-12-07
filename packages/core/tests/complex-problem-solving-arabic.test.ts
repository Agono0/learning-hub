/**
 * @file packages/core/tests/complex-problem-solving-arabic.test.ts
 * @description The engine's own sentences come back in Arabic when asked (CPX-101, CPX-102),
 * and asking changes no number, id or tier.
 */
import { describe, expect, it } from 'vitest'
import {
  CANONICAL_CPS_SCENARIOS,
  evaluateCPSSession,
  resolveCPSLocale,
  simulateMicroWorldStep,
  type MicroWorldState,
} from '../src/complex-problem-solving'

const scenario = CANONICAL_CPS_SCENARIOS[0]!
const base: MicroWorldState = {
  currentCycle: 1,
  variableValues: Object.fromEntries(scenario.variables.map((v) => [v.id, v.initialValue])),
  activeDelays: [],
  inspectedVariables: [],
  executedPolicyIds: [],
  systemCollapsed: false,
}
const hasArabic = (s: string) => /[\u0600-\u06FF]/.test(s)

describe('locale resolution', () => {
  it('reads ar, ar-EG and AR as Arabic and everything else as English', () => {
    expect(resolveCPSLocale('ar')).toBe('ar')
    expect(resolveCPSLocale('ar-EG,en;q=0.8')).toBe('ar')
    expect(resolveCPSLocale('AR')).toBe('ar')
    expect(resolveCPSLocale('en-US')).toBe('en')
    expect(resolveCPSLocale(undefined)).toBe('en')
    expect(resolveCPSLocale(null)).toBe('en')
  })
})

describe('step feedback', () => {
  const policy = scenario.availablePolicies[0]!

  it('is English by default and Arabic on request, with identical numbers', () => {
    const en = simulateMicroWorldStep(scenario.id, base, [policy.id])
    const ar = simulateMicroWorldStep(scenario.id, base, [policy.id], [], 'ar')
    expect(en.stepFeedback[0]).toMatch(/^Executed /)
    expect(hasArabic(ar.stepFeedback[0]!)).toBe(true)
    expect(ar.stepFeedback[0]).toContain(policy.name)
    expect(ar.nextState).toEqual(en.nextState)
  })

  it('writes the collapse warning in Arabic and keeps the state flag', () => {
    const critical = scenario.variables.find((v) => v.isCritical)!
    const broken: MicroWorldState = {
      ...base,
      variableValues: { ...base.variableValues, [critical.id]: critical.maxSafe + 1000 },
    }
    const ar = simulateMicroWorldStep(scenario.id, broken, [], [], 'ar')
    expect(ar.nextState.systemCollapsed).toBe(true)
    expect(hasArabic(ar.collapseWarning!)).toBe(true)
    expect(ar.collapseWarning).toContain(critical.id)
    expect(ar.stepFeedback.some((l) => l.startsWith('انهيار حرج'))).toBe(true)
  })
})

describe('session evaluation', () => {
  it('translates tier and pathology prose and nothing else', () => {
    const final: MicroWorldState = { ...base, currentCycle: 4, inspectedVariables: [] }
    const en = evaluateCPSSession(scenario.id, final)
    const ar = evaluateCPSSession(scenario.id, final, 'ar')
    expect(hasArabic(ar.tierDescription)).toBe(true)
    expect(ar.tier).toBe(en.tier)
    expect(ar.compositeCPSIndex).toBe(en.compositeCPSIndex)
    expect(ar.detectedPathologies.map((p) => p.pathology)).toEqual(
      en.detectedPathologies.map((p) => p.pathology),
    )
    for (const p of ar.detectedPathologies) {
      expect(hasArabic(p.title)).toBe(true)
      expect(hasArabic(p.evidence)).toBe(true)
      expect(hasArabic(p.mitigation)).toBe(true)
    }
    expect(en.detectedPathologies.length).toBeGreaterThan(0)
  })
})
