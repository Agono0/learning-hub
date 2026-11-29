import { describe, expect, it } from 'vitest'
import {
  forgetNativeLockToken,
  nativeReleaseToken,
  rememberNativeLockToken,
  type TokenStorage,
} from '../src/lib/focus-native-token'

function memoryStorage(): TokenStorage {
  const data = new Map<string, string>()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

const broken: TokenStorage = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
  removeItem: () => {
    throw new Error('blocked')
  },
}

describe('native focus lock token memory', () => {
  it('releases with the token the lock was applied with, even after a rotation', () => {
    const s = memoryStorage()
    rememberNativeLockToken('applied-token', s)
    expect(nativeReleaseToken('rotated-token', s)).toBe('applied-token')
  })

  it('falls back to the current pairing token when nothing was remembered', () => {
    expect(nativeReleaseToken('current', memoryStorage())).toBe('current')
  })

  it('forgets the token after release so the next lock starts clean', () => {
    const s = memoryStorage()
    rememberNativeLockToken('applied-token', s)
    forgetNativeLockToken(s)
    expect(nativeReleaseToken('current', s)).toBe('current')
  })

  it('keeps an empty applied token empty instead of swapping in the current one', () => {
    const s = memoryStorage()
    rememberNativeLockToken('', s)
    expect(nativeReleaseToken('current', s)).toBe('')
  })

  it('never throws when storage is blocked and uses the current token', () => {
    expect(() => rememberNativeLockToken('x', broken)).not.toThrow()
    expect(nativeReleaseToken('current', broken)).toBe('current')
    expect(() => forgetNativeLockToken(broken)).not.toThrow()
  })

  it('uses the current token when there is no storage at all', () => {
    expect(nativeReleaseToken('current', null)).toBe('current')
    expect(() => rememberNativeLockToken('x', null)).not.toThrow()
  })
})
