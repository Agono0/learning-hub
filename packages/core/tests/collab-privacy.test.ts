import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PRESENCE_SETTINGS,
  participantListEmptyState,
  presenceIsHidden,
  routingRow,
  stripPresence,
  visibleParticipants,
  type CollabPresenceState,
  type PresenceSettings,
} from '../src/collaborative'

const state: CollabPresenceState = {
  sessionId: 's1',
  userId: 'u1',
  name: 'Mona',
  activity: 'editing',
  cursor: { blockId: 'b4', offset: 12 },
  blockId: 'b4',
}
const on = DEFAULT_PRESENCE_SETTINGS
const set = (over: Partial<PresenceSettings>): PresenceSettings => ({ ...on, ...over })

describe('stripPresence', () => {
  it('shares everything for a writer with every switch on', () => {
    expect(stripPresence(state, on, 'write')).toEqual(state)
  })

  it('hides a user who turned "show me" off', () => {
    expect(stripPresence(state, set({ visible: false }), 'write')).toBeNull()
  })

  it('keeps the participant listed as viewing-or-editing but without a position when the cursor is off', () => {
    const out = stripPresence(state, set({ cursor: false }), 'write')
    expect(out).toMatchObject({ userId: 'u1', activity: 'editing', blockId: 'b4' })
    expect(out && 'cursor' in out).toBe(false)
  })

  it('omits the current block when that switch is off', () => {
    const out = stripPresence(state, set({ block: false }), 'write')
    expect(out && 'blockId' in out).toBe(false)
    expect(out?.cursor).toEqual(state.cursor)
  })

  it('never shares a cursor or block for a read-only user and reports them as viewing', () => {
    const out = stripPresence(state, on, 'read')
    expect(out).toEqual({ sessionId: 's1', userId: 'u1', name: 'Mona', activity: 'viewing' })
  })

  it('does not mutate its input', () => {
    const copy = JSON.parse(JSON.stringify(state))
    stripPresence(state, set({ cursor: false, block: false }), 'read')
    expect(state).toEqual(copy)
  })

  it('handles a state that has no cursor or block yet', () => {
    const bare: CollabPresenceState = {
      sessionId: 's',
      userId: 'u',
      name: 'N',
      activity: 'viewing',
    }
    expect(stripPresence(bare, on, 'write')).toEqual(bare)
    const nulls: CollabPresenceState = { ...bare, cursor: null, blockId: null }
    const out = stripPresence(nulls, on, 'write')
    expect(out && 'cursor' in out).toBe(false)
  })
})

describe('visibleParticipants', () => {
  it('drops hidden users and keeps the order of the rest', () => {
    const mk = (id: string, settings: PresenceSettings) => ({
      state: { ...state, userId: id, sessionId: `s-${id}` },
      settings,
      role: 'write' as const,
    })
    const out = visibleParticipants([mk('a', on), mk('b', set({ visible: false })), mk('c', on)])
    expect(out.map((p) => p.userId)).toEqual(['a', 'c'])
  })

  it('returns an empty list for an empty room', () => {
    expect(visibleParticipants([])).toEqual([])
  })
})

describe('presenceIsHidden', () => {
  it('is false only when all three switches are on', () => {
    expect(presenceIsHidden(on)).toBe(false)
    expect(presenceIsHidden(set({ visible: false }))).toBe(true)
    expect(presenceIsHidden(set({ cursor: false }))).toBe(true)
    expect(presenceIsHidden(set({ block: false }))).toBe(true)
  })
})

describe('participantListEmptyState', () => {
  it('says presence is hidden when the viewer hid themselves and nobody else is shown', () => {
    expect(participantListEmptyState([], set({ visible: false }))).toBe('presence_hidden')
  })

  it('says alone when the viewer is visible and alone', () => {
    expect(participantListEmptyState([], on)).toBe('alone')
  })

  it('has no empty state when there is someone to show', () => {
    expect(participantListEmptyState([state], set({ visible: false }))).toBeNull()
  })
})

describe('routingRow', () => {
  it('keeps only what routing needs and no cursor or block', () => {
    expect(routingRow(state)).toEqual({ sessionId: 's1', userId: 'u1' })
  })
})
