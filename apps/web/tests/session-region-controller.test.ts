/**
 * Region screen helpers (PRM-352): one label per state, the line naming both places, the jump line
 * only when the numbers exist, and only a pending check being answerable.
 */
import { describe, expect, it } from 'vitest'
import {
  answerResultKey,
  canAnswer,
  challengeLine,
  jumpLine,
  reasonKey,
  stateLabelKey,
  stateTone,
} from '../src/lib/session-region-controller'
import type { RegionChallenge } from '@learning-hub/core/auth/index'

const challenge = (over: Partial<RegionChallenge> = {}): RegionChallenge => ({
  id: 'c1',
  sessionId: 's1',
  reason: 'new_region',
  fromRegion: 'Cairo, Egypt',
  toRegion: 'London, United Kingdom',
  state: 'pending',
  createdAt: '2026-06-30T12:00:00.000Z',
  resolvedAt: null,
  ...over,
})

describe('labels', () => {
  it('names each reason and state', () => {
    expect(reasonKey('impossible_travel')).toBe('region.reason.impossible_travel')
    expect(stateLabelKey('confirmed')).toBe('region.state.confirmed')
    expect(stateTone('expired')).toBe('expired')
  })

  it('says what changed, naming both places', () => {
    expect(challengeLine(challenge())).toEqual({
      key: 'region.line.from',
      params: { from: 'Cairo, Egypt', to: 'London, United Kingdom' },
    })
  })

  it('says only where the session is when nothing came before', () => {
    expect(challengeLine(challenge({ fromRegion: null }))).toEqual({
      key: 'region.line.first',
      params: { to: 'London, United Kingdom' },
    })
  })
})

describe('numbers', () => {
  it('writes the jump when both numbers exist', () => {
    expect(
      jumpLine({
        challenge: true,
        reason: 'impossible_travel',
        region: 'London, United Kingdom',
        km: 3497,
        minutes: 1,
      }),
    ).toEqual({ key: 'region.jump', params: { km: 3497, minutes: 1 } })
  })

  it('writes nothing when there is no previous region', () => {
    expect(
      jumpLine({ challenge: false, reason: null, region: 'Cairo, Egypt', km: null, minutes: null }),
    ).toBeNull()
    expect(jumpLine(null)).toBeNull()
  })
})

describe('answering', () => {
  it('lets only a pending check be answered', () => {
    expect(canAnswer(challenge())).toBe(true)
    expect(canAnswer(challenge({ state: 'confirmed' }))).toBe(false)
    expect(canAnswer(null)).toBe(false)
  })

  it('says whether the session survived', () => {
    expect(answerResultKey(true)).toBe('region.answer.ended')
    expect(answerResultKey(false)).toBe('region.answer.kept')
  })
})
