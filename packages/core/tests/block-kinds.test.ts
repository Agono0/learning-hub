/**
 * `BLOCK_KIND_TYPES` is the name-only list screens use to avoid loading zod; `BUILTIN_SPECS` is the
 * registry with each kind's props schema. They have to name the same kinds in the same order, or the
 * canvas's insert menu quietly offers a kind that does not exist, or misses one that does.
 */
import { describe, expect, it } from 'vitest'
import { BLOCK_KIND_TYPES } from '../src/blocks/kinds'
import { BUILTIN_SPECS } from '../src/blocks/specs'

describe('block kinds', () => {
  it('names every registered kind, in registry order', () => {
    expect([...BLOCK_KIND_TYPES]).toEqual(BUILTIN_SPECS.map((spec) => spec.type))
  })

  it('names no kind twice', () => {
    expect(new Set(BLOCK_KIND_TYPES).size).toBe(BLOCK_KIND_TYPES.length)
  })
})
