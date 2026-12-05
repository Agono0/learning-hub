/**
 * A custom session's selection (spec 10.107 CSM-001): the count is stated before the session starts,
 * suspended cards stay out unless asked, an empty source refuses to open, and the order is the one
 * the learner chose rather than a surprise.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_CUSTOM_SESSION_SIZE,
  buildCustomSelection,
  opensEmptySession,
  type CustomCandidate,
} from '../src/study-session/custom-selection'

const now = new Date('2026-12-01T12:00:00.000Z')
const card = (id: number, over: Partial<CustomCandidate> = {}): CustomCandidate => ({
  id,
  state: 2,
  due: '2026-12-01T08:00:00.000Z',
  createdAt: '2026-11-01T00:00:00.000Z',
  lapses: 0,
  stability: 5,
  suspended: false,
  ...over,
})

describe('buildCustomSelection', () => {
  it('states the count of the source before the session starts (CSM-001.1)', () => {
    const selection = buildCustomSelection(
      [card(1), card(2), card(3)],
      { state: 'due', order: 'scheduled', size: 50 },
      () => 0.5,
      now,
    )
    expect(selection.count).toBe(3)
    expect(selection.cards).toHaveLength(3)
  })

  it('keeps suspended cards out unless the learner asks (CSM-001.2)', () => {
    const candidates = [card(1), card(2, { suspended: true })]
    const quiet = buildCustomSelection(
      candidates,
      { state: 'all', order: 'scheduled', size: 10 },
      Math.random,
      now,
    )
    expect(quiet.count).toBe(1)
    const asked = buildCustomSelection(
      candidates,
      { state: 'all', order: 'scheduled', size: 10, includeSuspended: true },
      Math.random,
      now,
    )
    expect(asked.count).toBe(2)
  })

  it('refuses to open an empty session (CSM-001.4)', () => {
    const empty = buildCustomSelection(
      [],
      { state: 'due', order: 'scheduled', size: 20 },
      Math.random,
      now,
    )
    expect(opensEmptySession(empty)).toBe(true)
  })

  it('filters by state and caps the size', () => {
    const candidates = [
      card(1, { state: 0 }),
      card(2),
      card(3, { due: '2027-01-01T00:00:00.000Z' }),
    ]
    const fresh = buildCustomSelection(
      candidates,
      { state: 'new', order: 'scheduled', size: 10 },
      Math.random,
      now,
    )
    expect(fresh.cards.map((entry) => entry.id)).toEqual([1])
    const dueOnly = buildCustomSelection(
      candidates,
      { state: 'due', order: 'scheduled', size: 10 },
      Math.random,
      now,
    )
    expect(dueOnly.cards.map((entry) => entry.id)).toEqual([2])
    const capped = buildCustomSelection(
      [card(1), card(2), card(3)],
      { state: 'all', order: 'scheduled', size: 2 },
      Math.random,
      now,
    )
    expect(capped.count).toBe(2)
  })

  it('honours the stated order: hardest first by lapses then stability', () => {
    const candidates = [
      card(1, { lapses: 0, stability: 9 }),
      card(2, { lapses: 4 }),
      card(3, { lapses: 1 }),
    ]
    const selection = buildCustomSelection(
      candidates,
      { state: 'all', order: 'hardest', size: 10 },
      Math.random,
      now,
    )
    expect(selection.cards.map((entry) => entry.id)).toEqual([2, 3, 1])
  })

  it('never returns more than the hard maximum', () => {
    const many = Array.from({ length: MAX_CUSTOM_SESSION_SIZE + 25 }, (_, index) => card(index + 1))
    const selection = buildCustomSelection(
      many,
      { state: 'all', order: 'scheduled', size: 9999 },
      Math.random,
      now,
    )
    expect(selection.count).toBe(MAX_CUSTOM_SESSION_SIZE)
  })
})
