/** Spec 26 DISC-008: TXT metadata, unknown-key tolerance and the publish budget. */
import { describe, expect, it } from 'vitest'

import {
  decodeTxt,
  encodeTxt,
  isCompatibleVersion,
  isOpaqueDeviceId,
  requiredKeysFit,
  txtBytes,
  validateTxtSize,
} from '../src/discovery/txt'
import { TXT_HARD_CAP_BYTES, TXT_PUBLISH_CAP_BYTES } from '../src/discovery/constants'

const deviceId = 'a1b2c3d4e5f60718'

describe('TXT metadata', () => {
  it('publishes only the version, the capabilities and an opaque device id', () => {
    const entries = encodeTxt({ version: 1, capabilities: ['ble', 'lan'], deviceId })
    expect(entries).toEqual(['v=1', 'caps=lan,ble', 'did=a1b2c3d4e5f60718'])
  })

  it('keeps the required key set inside the smallest documented chipset cap', () => {
    expect(requiredKeysFit()).toBe(true)
  })

  it('round-trips and ignores an unknown key from a newer peer', () => {
    const parsed = decodeTxt([
      ...encodeTxt({ version: 1, capabilities: ['lan'], deviceId }),
      'future=1',
    ])
    expect(parsed.txt).toEqual({ version: 1, capabilities: ['lan'], deviceId })
    expect(parsed.unknown).toEqual({ future: '1' })
    expect(parsed.invalid).toEqual([])
  })

  it('lets a value contain the separator character', () => {
    const parsed = decodeTxt(['note=a=b'])
    expect(parsed.unknown).toEqual({ note: 'a=b' })
  })

  it('reports an unusable known key instead of guessing', () => {
    const parsed = decodeTxt(['v=zero', 'did=aa:bb:cc:dd:ee:ff'])
    expect(parsed.txt.version).toBeUndefined()
    expect(parsed.txt.deviceId).toBeUndefined()
    expect(parsed.invalid).toEqual(['v', 'did'])
  })

  it('accepts a 390-byte payload and refuses one over the publish cap', () => {
    const filler = `x=${'y'.repeat(380)}`
    expect(txtBytes([filler])).toBe(383)
    expect(validateTxtSize([filler]).ok).toBe(true)
    const huge = `x=${'y'.repeat(TXT_PUBLISH_CAP_BYTES)}`
    const refused = validateTxtSize([huge])
    expect(refused.ok).toBe(false)
    expect(refused.reason).toBe('txt_too_large')
    expect(refused.limit).toBe(TXT_PUBLISH_CAP_BYTES)
  })

  it('never allows a payload past the hard cap, whatever limit the caller passes', () => {
    const huge = `x=${'y'.repeat(TXT_HARD_CAP_BYTES)}`
    const refused = validateTxtSize([huge], 10_000)
    expect(refused.ok).toBe(false)
    expect(refused.limit).toBe(TXT_HARD_CAP_BYTES)
  })

  it('treats a raw serial as an invalid device id', () => {
    expect(isOpaqueDeviceId('aa:bb:cc:dd:ee:ff')).toBe(false)
    expect(isOpaqueDeviceId(deviceId)).toBe(true)
  })

  it('ignores a peer advertising an incompatible protocol version', () => {
    expect(isCompatibleVersion({ version: 1 })).toBe(true)
    expect(isCompatibleVersion({ version: 2 })).toBe(false)
    expect(isCompatibleVersion({})).toBe(true)
  })
})
