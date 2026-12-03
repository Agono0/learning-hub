import { describe, expect, it, vi } from 'vitest'
import {
  encodeErrorFrame,
  isWireErrorCode,
  normalizeWireErrorCode,
  parseErrorFrame,
  WIRE_ERROR_CODES,
} from '../src/local-sync/protocol'

describe('wire error code set (LSYN-070 rule 1)', () => {
  it('is exactly the documented closed set, English codes (drift fails this test)', () => {
    expect([...WIRE_ERROR_CODES]).toEqual([
      'bad_chunk',
      'bad_auth',
      'out_of_scope',
      'budget_exceeded',
      'version_mismatch',
      'busy',
      'cancelled',
      'pair_revoked',
    ])
  })

  it('recognizes only members of the set', () => {
    expect(isWireErrorCode('busy')).toBe(true)
    expect(isWireErrorCode('not_a_code')).toBe(false)
    expect(isWireErrorCode(42)).toBe(false)
  })
})

describe('unknown codes (LSYN-070 rule 2)', () => {
  it('degrades an unknown code to bad_chunk and reports the raw value', () => {
    const onUnknown = vi.fn()
    expect(normalizeWireErrorCode('future_code', onUnknown)).toBe('bad_chunk')
    expect(onUnknown).toHaveBeenCalledWith('future_code')
  })

  it('passes known codes through untouched', () => {
    const onUnknown = vi.fn()
    expect(normalizeWireErrorCode('version_mismatch', onUnknown)).toBe('version_mismatch')
    expect(onUnknown).not.toHaveBeenCalled()
  })
})

describe('error frames (LSYN-070 rule 4)', () => {
  it('round-trips a frame carrying only the session id and the code', () => {
    const frame = parseErrorFrame(encodeErrorFrame('sess-1', 'budget_exceeded'))
    expect(frame).toEqual({ sessionId: 'sess-1', code: 'budget_exceeded' })
    expect(Object.keys(frame!)).toHaveLength(2)
  })

  it('refuses to encode a code outside the set', () => {
    expect(() => encodeErrorFrame('sess-1', 'made_up' as never)).toThrow()
  })

  it('normalizes an unknown incoming code and drops any extra payload fields', () => {
    const onUnknown = vi.fn()
    const frame = parseErrorFrame(
      JSON.stringify({ type: 'error', sessionId: 's', code: 'weird', secret: 'x' }),
      onUnknown,
    )
    expect(frame).toEqual({ sessionId: 's', code: 'bad_chunk' })
    expect(onUnknown).toHaveBeenCalledWith('weird')
  })

  it('returns null for malformed frames', () => {
    expect(parseErrorFrame('not json')).toBeNull()
    expect(parseErrorFrame(JSON.stringify({ type: 'error', code: 'busy' }))).toBeNull()
    expect(
      parseErrorFrame(JSON.stringify({ type: 'offer', sessionId: 's', code: 'busy' })),
    ).toBeNull()
  })
})
