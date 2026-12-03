/** Export metadata and what must never leave the device (MKT-306). */
import { describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS } from '../src/design-systems'
import {
  DEVICE_STATE_KEYS,
  EXPORT_META_FIELDS,
  exportMetadata,
  roundTrip,
  stripDeviceState,
} from '../src/design-systems/export-meta'

const doc = BUILTIN_DESIGNS[0]

describe('metadata', () => {
  it('carries name, author, licence, version and the app version', () => {
    const meta = exportMetadata(doc, '1.4.0', 3)
    expect(Object.keys(meta)).toEqual([...EXPORT_META_FIELDS])
    expect(meta).toEqual({
      name: doc.name,
      author: doc.author,
      license: doc.license,
      version: 3,
      appVersion: '1.4.0',
    })
  })
})

describe('device state', () => {
  it('strips an active flag and an install date before writing', () => {
    const dirty = { ...doc, active: true, installDate: '2026-11-01' } as typeof doc
    const result = stripDeviceState(dirty)
    expect(result.removed).toEqual(['active', 'installDate'])
    expect('active' in (result.doc as unknown as Record<string, unknown>)).toBe(false)
  })

  it('removes nothing from a clean document', () => {
    expect(stripDeviceState(doc)).toEqual({ doc, removed: [] })
  })

  it('guards every key it knows about', () => {
    expect(DEVICE_STATE_KEYS).toContain('deviceId')
    expect(DEVICE_STATE_KEYS).toContain('deviceKey')
  })
})

describe('round trip', () => {
  it('serializes one design to the same bytes twice', () => {
    const trip = roundTrip(doc)
    expect(trip.ok).toBe(true)
    expect(trip.first).toBe(trip.second)
  })

  it('stays byte identical after a device state key is stripped', () => {
    const dirty = { ...doc, deviceId: 'abc' } as typeof doc
    expect(roundTrip(dirty).ok).toBe(true)
  })

  it('keeps the document name in its own script', () => {
    const arabic = { ...doc, name: 'هدوء' }
    expect(roundTrip(arabic).first).toContain('هدوء')
  })
})
