import { describe, expect, it } from 'vitest'
import { strayPython } from './check-stray-python.mjs'

describe('strayPython', () => {
  it('flags a one-off patch script at the repo root', () => {
    expect(strayPython(['package.json', 'patch_118e.py'])).toEqual(['patch_118e.py'])
  })
  it('flags python in a scripts or package directory', () => {
    expect(strayPython(['scripts/fix_x.py', 'packages/core/tmp.py'])).toHaveLength(2)
  })
  it('allows the vendored skills tree', () => {
    expect(strayPython(['.claude/skills/ui-ux-pro-max/scripts/core.py'])).toEqual([])
  })
  it('does not flag non-python files', () => {
    expect(strayPython(['scripts/check-stray-python.mjs', 'README.md'])).toEqual([])
  })
})
