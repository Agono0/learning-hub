import { describe, expect, it } from 'vitest'
import { parseAppliedRecord, undoPayload } from '../src/lib/profile-applied'

const base = {
  changes: [],
  archetypeLabel: 'Sprinter',
  previous: { sessionMinutes: 25, desiredRetention: 0.9 },
}

const profile = {
  version: 1 as const,
  archetypeId: 'sprinter' as const,
  archetypeLabel: 'Old label',
  traits: {
    chronotype: 'lark' as const,
    attentionStyle: 'sprints' as const,
    goalHorizon: 'exam' as const,
    challengeAppetite: 0.5,
    structureNeed: 0.5,
    noveltySeeking: 0.5,
  },
  sessionLengthPref: 25,
  appliedKnobs: {},
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('parseAppliedRecord', () => {
  it('treats missing, bad and incomplete records as absent', () => {
    expect(parseAppliedRecord(null)).toBeNull()
    expect(parseAppliedRecord('{not json')).toBeNull()
    expect(parseAppliedRecord('"x"')).toBeNull()
    expect(parseAppliedRecord(JSON.stringify({ ...base, archetypeLabel: undefined }))).toBeNull()
    expect(
      parseAppliedRecord(JSON.stringify({ ...base, previous: { sessionMinutes: 25 } })),
    ).toBeNull()
  })

  it('reads a record written by older code with no previous profile', () => {
    const r = parseAppliedRecord(JSON.stringify(base))!
    expect(r.archetypeLabel).toBe('Sprinter')
    expect('previousProfile' in r).toBe(false)
  })

  it('keeps an explicit null previous profile', () => {
    expect(
      parseAppliedRecord(JSON.stringify({ ...base, previousProfile: null }))!.previousProfile,
    ).toBeNull()
  })

  it('drops a stored profile that no longer validates', () => {
    const r = parseAppliedRecord(JSON.stringify({ ...base, previousProfile: { nonsense: true } }))!
    expect('previousProfile' in r).toBe(false)
  })
})

describe('undoPayload', () => {
  it('sends only the two knobs for an old record', () => {
    expect(undoPayload({ ...base })).toEqual({ sessionMinutes: 25, desiredRetention: 0.9 })
  })

  it('clears the profile when there was none before', () => {
    expect(undoPayload({ ...base, previousProfile: null })).toEqual({
      sessionMinutes: 25,
      desiredRetention: 0.9,
      learnerProfile: null,
    })
  })

  it('restores the earlier profile', () => {
    const parsed = parseAppliedRecord(JSON.stringify({ ...base, previousProfile: profile }))!
    expect(undoPayload(parsed).learnerProfile).toMatchObject({ archetypeLabel: 'Old label' })
  })
})
