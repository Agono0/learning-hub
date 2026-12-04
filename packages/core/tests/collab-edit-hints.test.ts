import { describe, expect, it } from 'vitest'
import {
  HINT_CLEAR_MS,
  OVERLAP_MS,
  aggregateHints,
  type HintParticipant,
} from '../src/collaborative/edit-hints'

const NOW = 1_000_000

function participant(overrides: Partial<HintParticipant> = {}): HintParticipant {
  return {
    userId: 'nour',
    name: 'Nour',
    blockId: 'b1',
    lastRefreshAt: NOW - 1_000,
    canEdit: true,
    ...overrides,
  }
}

describe('aggregateHints', () => {
  it('shows a singular hint', () => {
    const hints = aggregateHints([participant()], { now: NOW })
    expect(hints).toHaveLength(1)
    expect(hints[0]?.label).toBe('Nour is editing')
    expect(hints[0]?.plural).toBe(false)
  })

  it('shows a plural hint with both names', () => {
    const hints = aggregateHints([participant(), participant({ userId: 'omar', name: 'Omar' })], {
      now: NOW,
    })
    expect(hints).toHaveLength(1)
    expect(hints[0]?.label).toBe('2 people editing')
    expect(hints[0]?.names).toEqual(['Nour', 'Omar'])
    expect(hints[0]?.plural).toBe(true)
  })

  it('shows one hint per block', () => {
    const hints = aggregateHints(
      [participant(), participant({ userId: 'omar', name: 'Omar', blockId: 'b2' })],
      { now: NOW },
    )
    expect(hints.map((h) => h.blockId)).toEqual(['b1', 'b2'])
  })

  it('drops a stale hint', () => {
    const hints = aggregateHints([participant({ lastRefreshAt: NOW - HINT_CLEAR_MS })], {
      now: NOW,
    })
    expect(hints).toHaveLength(0)
  })

  it('hides every hint in read-only mode', () => {
    expect(aggregateHints([participant()], { now: NOW, readOnly: true })).toHaveLength(0)
  })

  it('hides hints in focus mode unless they are turned on', () => {
    expect(aggregateHints([participant()], { now: NOW, focusMode: true })).toHaveLength(0)
    expect(
      aggregateHints([participant()], { now: NOW, focusMode: true, hintsInFocusMode: true }),
    ).toHaveLength(1)
  })

  it('skips a block the local user cannot see', () => {
    const hints = aggregateHints([participant()], {
      now: NOW,
      visibleBlockIds: new Set(['b2']),
    })
    expect(hints).toHaveLength(0)
  })

  it('never lists the local user', () => {
    const hints = aggregateHints([participant()], { now: NOW, selfUserId: 'nour' })
    expect(hints).toHaveLength(0)
  })

  it('skips a read-only participant', () => {
    const hints = aggregateHints([participant({ canEdit: false })], { now: NOW })
    expect(hints).toHaveLength(0)
  })

  it('shows the overlap while the local user types', () => {
    const hints = aggregateHints([participant()], {
      now: NOW,
      typedBlockId: 'b1',
      typedAt: NOW - OVERLAP_MS + 1,
    })
    expect(hints[0]?.overlap).toBe(true)
    expect(hints[0]?.label).toBe('you and Nour')
  })

  it('drops the overlap after 5 s', () => {
    const hints = aggregateHints([participant()], {
      now: NOW,
      typedBlockId: 'b1',
      typedAt: NOW - OVERLAP_MS - 1,
    })
    expect(hints[0]?.overlap).toBe(false)
    expect(hints[0]?.label).toBe('Nour is editing')
  })
})
