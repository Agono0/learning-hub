import { describe, expect, it } from 'vitest'
import { decideStart } from '../src/study-session/start'
import {
  validateSessionEdit,
  findOverlaps,
  bulkWithinOneDay,
  correctedMinutes,
} from '../src/study-session/corrections'

describe('decideStart (PLN-132)', () => {
  const block = { id: 'b1', courseId: 3, deckId: 9, remainingMinutes: 40 }
  it('inherits course, deck and remaining minutes from the block', () => {
    const d = decideStart({ block, cardCount: 20 })
    expect(d).toMatchObject({
      kind: 'start',
      plan: { blockId: 'b1', courseId: 3, deckId: 9, minutes: 40, breaksOffered: true },
    })
  })
  it('starts a 10 minute block with no break', () => {
    const d = decideStart({ block: { ...block, remainingMinutes: 10 } })
    expect(d).toMatchObject({
      kind: 'start',
      plan: { minutes: 10, workMinutes: 10, breaksOffered: false },
    })
  })
  it('refuses above 100 cards and names the limit', () => {
    expect(decideStart({ block, cardCount: 101 })).toEqual({
      kind: 'refused',
      refusal: { code: 'too-many-cards', limit: 100, requested: 101 },
    })
  })
  it('offers resume for an open session, and lets the user start again', () => {
    expect(decideStart({ block, openSessionForBlock: { id: 's1' } })).toEqual({
      kind: 'resume',
      sessionId: 's1',
    })
    expect(decideStart({ block, openSessionForBlock: { id: 's1' }, startAnother: true }).kind).toBe(
      'start',
    )
  })
  it('does not offer start on a complete block', () => {
    expect(decideStart({ block: { ...block, complete: true } })).toMatchObject({
      kind: 'refused',
      refusal: { code: 'block-complete', offer: 'new-unlinked-session' },
    })
  })
  it('a queue start adopts nothing from a block', () => {
    expect(decideStart({}).kind).toBe('start')
    expect(decideStart({})).toMatchObject({ plan: { blockId: null, courseId: null, deckId: null } })
  })
})

describe('corrections (PLN-133)', () => {
  const now = '2026-12-01T12:00:00.000Z'
  const s = { id: 'a', startedAt: '2026-12-01T08:00:00.000Z', endedAt: '2026-12-01T09:00:00.000Z' }
  const other = {
    id: 'b',
    startedAt: '2026-12-01T09:30:00.000Z',
    endedAt: '2026-12-01T10:30:00.000Z',
  }
  const base = { session: s, others: [s, other], allowParallel: false, nowIso: now }

  it('accepts a new end and computes minutes', () => {
    const r = validateSessionEdit({
      ...base,
      input: { endedAt: '2026-12-01T09:20:00.000Z', reason: 'forgot-timer' },
    })
    expect(r).toMatchObject({ ok: true, minutes: 80 })
  })
  it('refuses an overlap naming the other session unless parallel work is on', () => {
    const input = { endedAt: '2026-12-01T10:00:00.000Z', reason: 'forgot-timer' as const }
    expect(validateSessionEdit({ ...base, input })).toEqual({
      ok: false,
      error: { code: 'overlap', with: ['b'] },
    })
    expect(validateSessionEdit({ ...base, input, allowParallel: true }).ok).toBe(true)
  })
  it('touching ends are not an overlap', () => {
    expect(
      findOverlaps([other], 'a', '2026-12-01T08:30:00.000Z', '2026-12-01T09:30:00.000Z', now),
    ).toEqual([])
  })
  it('refuses end before start, the future, and a no-op', () => {
    expect(
      validateSessionEdit({
        ...base,
        input: { endedAt: '2026-12-01T07:00:00.000Z', reason: 'other' },
      }),
    ).toMatchObject({ error: { code: 'end-before-start' } })
    expect(
      validateSessionEdit({
        ...base,
        input: { endedAt: '2026-12-02T07:00:00.000Z', reason: 'other' },
      }),
    ).toMatchObject({ error: { code: 'in-the-future' } })
    expect(validateSessionEdit({ ...base, input: { reason: 'other' } })).toMatchObject({
      error: { code: 'nothing-to-change' },
    })
  })
  it('caps the note', () => {
    expect(
      validateSessionEdit({
        ...base,
        input: { endedAt: '2026-12-01T08:30:00.000Z', reason: 'other', note: 'x'.repeat(281) },
      }),
    ).toMatchObject({ error: { code: 'note-too-long' } })
  })
  it('allows bulk for one day only and sums corrected minutes', () => {
    expect(bulkWithinOneDay([s, other])).toBe(true)
    expect(bulkWithinOneDay([s, { ...other, startedAt: '2026-11-30T09:00:00.000Z' }])).toBe(false)
    expect(
      correctedMinutes([
        { corrected: true, minutes: 30 },
        { corrected: false, minutes: 60 },
      ]),
    ).toBe(30)
  })
})
