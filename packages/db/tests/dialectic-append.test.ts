import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { DebateTurn } from '@learning-hub/core/dialectic/index'
import {
  MAX_DEBATE_TRANSCRIPT_TURNS,
  appendDialecticTurn,
  appendDialecticTurnSafely,
  getDialecticDebate,
  initDb,
  recordDialecticDebate,
  setDb,
  submitDialecticVerdict,
  type LearningHubDB,
} from '../src/index'

/**
 * Debate growth (DIA-106, DIA-504): the append is validated, serialised in one
 * transaction, refuses a duplicate turn id and a full transcript, and never
 * clears a stored ruling.
 */

let db: LearningHubDB
let tmp: string

function turn(id: string, text = 'A further argument in this exchange.'): DebateTurn {
  return {
    id,
    speaker: 'human_judge',
    speakerName: 'Learner',
    argumentText: text,
    fallaciesFlagged: [],
    timestamp: '2026-12-01T01:00:00.000Z',
  }
}

function newDebate() {
  return recordDialecticDebate({
    topic: 'Is spaced retrieval better than rereading?',
    thesisAgentRole: 'The Advocate',
    antithesisAgentRole: 'The Skeptic',
    transcript: [turn('t1'), turn('t2')],
  })
}

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'lh-dialectic-append-'))
  db = await initDb({ path: join(tmp, 'debates.db') })
  setDb(db)
})

afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

describe('appendDialecticTurnSafely (DIA-106 / DIA-504)', () => {
  it('appends the turn last and reads it back', () => {
    const debate = newDebate()
    const result = appendDialecticTurnSafely(debate.id, turn('t3', 'A closing turn.'))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.debate.transcript.map((t) => t.id)).toEqual(['t1', 't2', 't3'])
    expect(getDialecticDebate(debate.id)?.transcript.at(-1)?.id).toBe('t3')
  })

  it('returns not_found and writes nothing for a missing debate', () => {
    const result = appendDialecticTurnSafely(999_999, turn('t9'))
    expect(result).toEqual({ ok: false, reason: 'not_found' })
  })

  it('refuses a duplicate turn id', () => {
    const debate = newDebate()
    const result = appendDialecticTurnSafely(debate.id, turn('t1', 'Same id as the first turn.'))

    expect(result).toEqual({ ok: false, reason: 'duplicate_turn_id' })
    expect(getDialecticDebate(debate.id)?.transcript).toHaveLength(2)
  })

  it('refuses a turn the schema rejects', () => {
    const debate = newDebate()
    const result = appendDialecticTurnSafely(debate.id, turn('t4', '   '))

    expect(result).toEqual({ ok: false, reason: 'invalid_turn' })
    expect(getDialecticDebate(debate.id)?.transcript).toHaveLength(2)
  })

  it('trims the appended text', () => {
    const debate = newDebate()
    const result = appendDialecticTurnSafely(debate.id, turn('t5', '  Padded argument.  '))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.debate.transcript.at(-1)?.argumentText).toBe('Padded argument.')
  })

  it('refuses a turn once the transcript is full', () => {
    const debate = recordDialecticDebate({
      topic: 'Full transcript',
      thesisAgentRole: 'A',
      antithesisAgentRole: 'B',
      transcript: Array.from({ length: MAX_DEBATE_TRANSCRIPT_TURNS }, (_, i) => turn(`f${i}`)),
    })
    const result = appendDialecticTurnSafely(debate.id, turn('one-too-many'))

    expect(result).toEqual({ ok: false, reason: 'transcript_full' })
  })

  it('leaves a stored ruling and its score in place', () => {
    const debate = newDebate()
    const ruled = submitDialecticVerdict(
      debate.id,
      'Both sides hold under different conditions.',
      64,
      0,
    )
    expect(ruled?.debate.learnerVerdict).toBeTruthy()

    const result = appendDialecticTurnSafely(debate.id, turn('t6'))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.debate.learnerVerdict).toBe('Both sides hold under different conditions.')
    expect(result.debate.learnerScore).toBe(64)
  })

  it('serialises two appends so neither turn is lost', () => {
    const debate = newDebate()
    appendDialecticTurnSafely(debate.id, turn('a1'))
    appendDialecticTurnSafely(debate.id, turn('a2'))

    const stored = getDialecticDebate(debate.id)
    expect(stored?.transcript.map((t) => t.id)).toEqual(['t1', 't2', 'a1', 'a2'])
  })

  it('keeps the legacy row-shaped wrapper working for CLI and MCP callers', () => {
    const debate = newDebate()
    const updated = appendDialecticTurn(debate.id, turn('l1'))
    expect(updated?.transcript).toHaveLength(3)
    expect(appendDialecticTurn(999_999, turn('l2'))).toBeUndefined()
  })
})
