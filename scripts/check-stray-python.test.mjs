import { describe, expect, it } from 'vitest'
import { hasPythonShebang, strayPython } from './check-stray-python.mjs'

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
  it('flags python extensions in any case and the stub and windowed variants', () => {
    expect(strayPython(['tools/PATCH.PY', 'x.pyw', 'docs/patch.pyi'])).toHaveLength(3)
  })
  it('flags a lane script name inside the vendored tree but not real vendored code', () => {
    expect(strayPython(['.claude/skills/ui-ux-pro-max/patch_x.py'])).toHaveLength(1)
    expect(strayPython(['.claude/skills/ui-ux-pro-max/scripts/core.py'])).toEqual([])
  })
  it('does not treat a lookalike directory as the vendored tree', () => {
    expect(strayPython(['.claude/skills/ui-ux-pro-max-evil/x.py'])).toHaveLength(1)
  })
  it('reads a python shebang', () => {
    expect(hasPythonShebang('#!/usr/bin/env python3')).toBe(true)
    expect(hasPythonShebang('#!/bin/bash')).toBe(false)
  })
})
