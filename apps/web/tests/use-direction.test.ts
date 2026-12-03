import { describe, expect, it } from 'vitest'
import { directionOf } from '../src/lib/use-direction'

describe('directionOf', () => {
  it('reads rtl from the root element and nothing else', () => {
    expect(directionOf({ documentElement: { dir: 'rtl' } })).toBe('rtl')
    expect(directionOf({ documentElement: { dir: 'ltr' } })).toBe('ltr')
  })

  it('treats a missing, empty or unknown direction as ltr', () => {
    expect(directionOf(null)).toBe('ltr')
    expect(directionOf({ documentElement: null })).toBe('ltr')
    expect(directionOf({ documentElement: {} })).toBe('ltr')
    expect(directionOf({ documentElement: { dir: 'auto' } })).toBe('ltr')
    expect(directionOf({ documentElement: { dir: 'RTL' } })).toBe('ltr')
  })
})
