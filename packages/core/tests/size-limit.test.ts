import { describe, expect, it } from 'vitest'
import {
  IMAGE_ALLOWANCE_CHARS,
  SIZE_UNIT,
  admitInput,
  canSave,
  roomIndicator,
  sizeOf,
  sizeRefusalMessage,
} from '../src/plans/size-limit'

describe('one unit (PSL-001 rule 1)', () => {
  it('counts code points plus a stated allowance per image', () => {
    expect(sizeOf({ text: 'abc' })).toBe(3)
    expect(sizeOf({ text: 'a😀' })).toBe(2)
    expect(sizeOf({ text: 'ab', images: 2 })).toBe(2 + 2 * IMAGE_ALLOWANCE_CHARS)
  })
  it('names the same unit in the indicator and the refusal', () => {
    expect(roomIndicator(5, 10).unit).toBe(SIZE_UNIT)
    expect(sizeRefusalMessage(12, 10)).toContain(SIZE_UNIT)
    expect(sizeRefusalMessage(12, 10)).not.toMatch(/byte/i)
  })
  it('writes the numbers in the reader locale digits', () => {
    expect(sizeRefusalMessage(1200, 1000, 'ar-EG')).toContain('١٬٢٠٠')
  })
})

describe('the indicator (rule 2)', () => {
  it('is hidden below nine tenths and shown from there', () => {
    expect(roomIndicator(89, 100).visible).toBe(false)
    expect(roomIndicator(90, 100)).toMatchObject({ visible: true, remaining: 10, atCap: false })
    expect(roomIndicator(100, 100)).toMatchObject({ atCap: true, overCap: false, remaining: 0 })
    expect(roomIndicator(120, 100)).toMatchObject({ overCap: true, remaining: 0 })
  })
  it('rejects a non-positive cap', () => {
    expect(() => roomIndicator(1, 0)).toThrow(RangeError)
  })
})

describe('typing and pasting at the cap (rules 2 and 4)', () => {
  it('accepts input that fits whole', () => {
    expect(admitInput({ text: 'abc' }, 'de', 10)).toEqual({
      accepted: 'de',
      cutAt: null,
      refused: false,
    })
  })
  it('accepts a paste up to the cap and marks the cut point', () => {
    expect(admitInput({ text: 'abcd' }, 'efghij', 7)).toEqual({
      accepted: 'efg',
      cutAt: 3,
      refused: false,
    })
  })
  it('refuses further input at the cap without touching typed text', () => {
    expect(admitInput({ text: 'abcde' }, 'f', 5)).toEqual({ accepted: '', cutAt: 0, refused: true })
  })
  it('cuts on a code point, never inside an emoji', () => {
    expect(admitInput({ text: '' }, '😀😀😀', 2)).toEqual({
      accepted: '😀😀',
      cutAt: 2,
      refused: false,
    })
  })
  it('counts the image allowance against the room', () => {
    expect(admitInput({ text: '', images: 1 }, 'abc', IMAGE_ALLOWANCE_CHARS + 2).accepted).toBe(
      'ab',
    )
  })
})

describe('a lowered cap (rule 5)', () => {
  it('saves within the cap', () => {
    expect(canSave({ size: 90, cap: 100, loadedSize: 90 })).toBe(true)
  })
  it('lets an over-cap page be edited down but not grow', () => {
    expect(canSave({ size: 140, cap: 100, loadedSize: 150 })).toBe(true)
    expect(canSave({ size: 150, cap: 100, loadedSize: 150 })).toBe(true)
    expect(canSave({ size: 151, cap: 100, loadedSize: 150 })).toBe(false)
  })
})
