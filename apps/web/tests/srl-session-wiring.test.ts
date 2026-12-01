/**
 * The SRL studio's wiring to `/api/srl/sessions` (spec 46.01 MTC-107): what it sends when a cycle
 * opens and closes, and which stored cycle it resumes. The scores must stay on the 0..1 scale the
 * engine and the route use, and a resumed cycle must be the open one for the same challenge.
 */
import { describe, expect, it } from 'vitest'
import type { SRLSessionMetrics } from '@learning-hub/core/srl'
import {
  clampScore,
  completeBody,
  resumableSession,
  startBody,
  type SrlSessionView,
} from '../src/lib/srl-session'

const metrics = (over: Partial<SRLSessionMetrics> = {}): SRLSessionMetrics =>
  ({
    cyclicalMaturityIndex: 0.72,
    forethoughtPlanningQuality: 0.9,
    volitionalControlEfficiency: 0.6,
    attributionalResilienceScore: 0.8,
    goalAttainmentScale: 0.7,
    completedPhasesCount: 3,
    isForethoughtComplete: true,
    isPerformanceComplete: true,
    isReflectionComplete: true,
    currentMaturityTier: 'self_regulated',
    ...over,
  }) as SRLSessionMetrics

const session = (over: Partial<SrlSessionView> = {}): SrlSessionView => ({
  id: 'srl_1',
  challengeId: 'distributed_systems_consensus',
  status: 'open',
  ...over,
})

describe('srl session wiring', () => {
  it('keeps a score on the 0..1 scale the engine and the route use', () => {
    expect(clampScore(0.42)).toBe(0.42)
    expect(clampScore(-1)).toBe(0)
    expect(clampScore(7)).toBe(1)
    expect(clampScore(Number.NaN)).toBe(0)
  })

  it('opens a cycle with the plan the learner set', () => {
    const body = startBody({
      challengeId: 'distributed_systems_consensus',
      goalOrientation: 'mastery_approach',
      goalStatement: '  Verify ElectionSafety by hand  ',
      checkpointIds: ['c1', 'c2'],
    })
    expect(body).toEqual({
      action: 'start',
      challengeId: 'distributed_systems_consensus',
      goalOrientation: 'mastery_approach',
      goalStatement: 'Verify ElectionSafety by hand',
      checkpointIds: ['c1', 'c2'],
    })
  })

  it('leaves an empty goal statement out so the route supplies the challenge default', () => {
    const body = startBody({
      challengeId: 'c',
      goalOrientation: 'mastery_approach',
      goalStatement: '   ',
      checkpointIds: [],
    })
    expect('goalStatement' in body).toBe(false)
  })

  it('closes a cycle with the three phase scores, clamped', () => {
    const body = completeBody('srl_1', metrics({ forethoughtPlanningQuality: 1.4 }))
    expect(body).toEqual({
      action: 'complete',
      sessionId: 'srl_1',
      forethoughtScore: 1,
      volitionalScore: 0.6,
      attributionScore: 0.8,
    })
  })

  it('resumes the newest open cycle for the same challenge', () => {
    const found = resumableSession(
      [
        session({ id: 'srl_new', status: 'completed' }),
        session({ id: 'srl_open' }),
        session({ id: 'srl_old' }),
      ],
      'distributed_systems_consensus',
    )
    expect(found?.id).toBe('srl_open')
  })

  it('resumes nothing when the only rows are completed or belong to another challenge', () => {
    expect(
      resumableSession([session({ status: 'completed' })], 'distributed_systems_consensus'),
    ).toBeNull()
    expect(
      resumableSession([session({ challengeId: 'other' })], 'distributed_systems_consensus'),
    ).toBeNull()
    expect(resumableSession([], 'distributed_systems_consensus')).toBeNull()
  })
})
