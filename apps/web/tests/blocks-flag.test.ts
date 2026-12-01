import { afterEach, describe, expect, it } from 'vitest'
import { blocksEditorEnabled } from '../src/components/pages/blocks/flag'

/**
 * The flag is on unless it is switched off: a fresh checkout edits pages as blocks, and only an
 * explicit `0` brings the Markdown body back. Every other value (including the old `1`) still
 * means on, so existing deployments that set it keep working.
 */
const saved = process.env.NEXT_PUBLIC_BLOCKS_EDITOR

afterEach(() => {
  if (saved === undefined) delete process.env.NEXT_PUBLIC_BLOCKS_EDITOR
  else process.env.NEXT_PUBLIC_BLOCKS_EDITOR = saved
})

describe('the block editor flag', () => {
  it('is on when the variable is unset', () => {
    delete process.env.NEXT_PUBLIC_BLOCKS_EDITOR
    expect(blocksEditorEnabled()).toBe(true)
  })

  it('is on for every value except 0', () => {
    for (const value of ['1', 'true', 'on', 'yes']) {
      process.env.NEXT_PUBLIC_BLOCKS_EDITOR = value
      expect(blocksEditorEnabled()).toBe(true)
    }
  })

  it('is off only for 0', () => {
    process.env.NEXT_PUBLIC_BLOCKS_EDITOR = '0'
    expect(blocksEditorEnabled()).toBe(false)
  })
})
