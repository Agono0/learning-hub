/** Spec 26 DISC-003, DISC-007: instance naming, the octet budget and conflict renames. */
import { describe, expect, it } from 'vitest'

import {
  conflictName,
  defaultInstanceName,
  instanceFqdn,
  looksLikeHardwareIdentifier,
  nameAttempts,
  normalizeInstanceName,
  utf8Octets,
  validateInstanceName,
} from '../src/discovery/naming'
import { MAX_INSTANCE_CHARS } from '../src/discovery/constants'

describe('instance naming', () => {
  it('accepts a 30-character Arabic name inside the 63-octet label budget', () => {
    const arabic = 'غ'.repeat(MAX_INSTANCE_CHARS)
    const validation = validateInstanceName(arabic)
    expect(utf8Octets(arabic)).toBe(60)
    expect(validation.ok).toBe(true)
    expect(validation.octets).toBe(60)
    expect(validation.limit).toBe(63)
  })

  it('rejects a name over the octet budget with the budget attached', () => {
    const validation = validateInstanceName('学'.repeat(22))
    expect(validation.ok).toBe(false)
    expect(validation.reason).toBe('too_many_octets')
    expect(validation.limit).toBe(63)
    expect(validation.octets).toBeGreaterThan(63)
  })

  it('rejects control characters and an empty name', () => {
    expect(validateInstanceName('bad\u0007name').reason).toBe('control_chars')
    expect(validateInstanceName('   ').reason).toBe('empty')
  })

  it('normalizes the same Arabic word written two ways to one name', () => {
    const precomposed = 'أحمد'
    const decomposed = 'أحمد'.normalize('NFD')
    expect(decomposed).not.toBe(precomposed)
    expect(normalizeInstanceName(decomposed)).toBe(normalizeInstanceName(precomposed))
  })

  it('keeps an Arabic base name intact when it renames with an ASCII suffix', () => {
    const renamed = conflictName('غرفة المعيشة', 2)
    expect(renamed).toBe('غرفة المعيشة (2)')
    expect(renamed.normalize('NFC')).toBe(renamed)
    expect(utf8Octets(renamed)).toBeLessThanOrEqual(63)
  })

  it('shortens the base, never the suffix, when a long name collides', () => {
    const long = 'غ'.repeat(30)
    const renamed = conflictName(long, 12)
    expect(renamed.endsWith(' (12)')).toBe(true)
    expect(utf8Octets(renamed)).toBeLessThanOrEqual(63)
  })

  it('numbers attempts from the base name upwards', () => {
    expect(nameAttempts('Kitchen', 4)).toEqual([
      'Kitchen',
      'Kitchen (2)',
      'Kitchen (3)',
      'Kitchen (4)',
    ])
  })

  it('defaults to a device label, never a hardware identifier', () => {
    expect(defaultInstanceName()).toBe('Learning Hub')
    expect(defaultInstanceName({ deviceModel: 'Pixel 9' })).toBe('Pixel 9')
    expect(looksLikeHardwareIdentifier('aa:bb:cc:dd:ee:ff')).toBe(true)
    expect(defaultInstanceName({ ownerLabel: 'aabbccddeeff' })).toBe('Learning Hub')
  })

  it('builds the browsable fully qualified name from one service constant', () => {
    expect(instanceFqdn('Kitchen')).toBe('Kitchen._learninghub-sync._tcp.local.')
  })
})
