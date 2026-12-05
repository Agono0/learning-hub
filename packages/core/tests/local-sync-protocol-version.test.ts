/**
 * Protocol version negotiation and feature advertisement (spec 26, DISC-054 and DISC-056).
 *
 * Two app versions agree on a protocol before a session starts: both sides advertise a supported
 * version range in discovery metadata and in the pairing handshake, and the session runs the
 * highest version both understand. No overlap means no session, with a named error that says which
 * side is behind. A version field that does not parse is treated as version zero and fails closed,
 * so a malformed advertisement can never talk a newer peer down to something it does not support.
 *
 * Features ride in a separate 16-bit field, not in the version: an unknown bit is ignored by the
 * receiver and never acknowledged, so adding a feature does not need a protocol bump.
 */
import { describe, expect, it } from 'vitest'
import {
  FEATURE_BUDGET_BITS,
  encodeFeatures,
  decodeFeatures,
  negotiateProtocol,
  parseProtocolRange,
  supportsFeature,
} from '../src/local-sync/protocol-version'

describe('protocol version negotiation', () => {
  it('picks the highest version both sides support', () => {
    const result = negotiateProtocol({ min: 1, max: 3 }, { min: 2, max: 5 })
    expect(result).toEqual({ ok: true, version: 3 })
  })

  it('picks the only shared version when the ranges just touch', () => {
    expect(negotiateProtocol({ min: 1, max: 2 }, { min: 2, max: 4 })).toEqual({
      ok: true,
      version: 2,
    })
  })

  it('refuses when the ranges do not overlap and names the side that is behind', () => {
    expect(negotiateProtocol({ min: 1, max: 2 }, { min: 3, max: 4 })).toEqual({
      ok: false,
      code: 'version_mismatch',
      behind: 'local',
    })
    expect(negotiateProtocol({ min: 3, max: 4 }, { min: 1, max: 2 })).toEqual({
      ok: false,
      code: 'version_mismatch',
      behind: 'remote',
    })
  })

  it('fails closed when the remote range does not parse', () => {
    for (const raw of ['', 'two', null, undefined, {}, { min: 'x', max: 3 }, { min: 3, max: 1 }]) {
      expect(negotiateProtocol({ min: 1, max: 2 }, raw)).toEqual({
        ok: false,
        code: 'version_mismatch',
        behind: 'remote',
      })
    }
  })

  it('reads a range out of the advertisement shapes discovery actually sends', () => {
    expect(parseProtocolRange('1-3')).toEqual({ min: 1, max: 3 })
    expect(parseProtocolRange('2')).toEqual({ min: 2, max: 2 })
    expect(parseProtocolRange({ min: 1, max: 3 })).toEqual({ min: 1, max: 3 })
    expect(parseProtocolRange('nope')).toBeNull()
  })

  it('reports versions only, never identifiers', () => {
    const seen: unknown[] = []
    negotiateProtocol({ min: 1, max: 2 }, { min: 3, max: 4 }, (event) => seen.push(event))
    expect(seen).toHaveLength(1)
    expect(seen[0]).toEqual({
      localMax: 2,
      remoteMin: 3,
      remoteMax: 4,
      outcome: 'version_mismatch',
    })
  })
})

describe('feature advertisement', () => {
  it('encodes named features into bits and decodes them back', () => {
    const bits = encodeFeatures(['bulk_transfer', 'attachments'])
    expect(decodeFeatures(bits)).toEqual({
      known: ['bulk_transfer', 'attachments'],
      unknownMask: 0,
    })
  })

  it('ignores bits it does not know instead of failing', () => {
    const bits = encodeFeatures(['bulk_transfer']) | (1 << 9)
    const decoded = decodeFeatures(bits)
    expect(decoded.known).toEqual(['bulk_transfer'])
    expect(decoded.unknownMask).toBe(1 << 9)
  })

  it('treats a missing or malformed bitfield as no features', () => {
    for (const raw of [undefined, null, '', 'x', -1, Number.NaN, 1.5]) {
      expect(decodeFeatures(raw)).toEqual({ known: [], unknownMask: 0 })
    }
  })

  it('keeps the bitfield inside its 16-bit budget', () => {
    expect(FEATURE_BUDGET_BITS).toBe(16)
    expect(() => encodeFeatures(['bulk_transfer', 'not_a_feature' as never])).toThrow()
    const everyBit = 0xffff
    expect(decodeFeatures(everyBit).unknownMask).toBeGreaterThan(0)
  })

  it('answers whether a peer supports one feature', () => {
    const bits = encodeFeatures(['attachments'])
    expect(supportsFeature(bits, 'attachments')).toBe(true)
    expect(supportsFeature(bits, 'bulk_transfer')).toBe(false)
    expect(supportsFeature(undefined, 'attachments')).toBe(false)
  })
})
