import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { hasPythonShebang, strayPython } from './check-stray-python.mjs'

describe('strayPython', () => {
  it('flags a one-off patch script at the repo root', () => {
    assert.deepEqual(strayPython(['package.json', 'patch_118e.py']), ['patch_118e.py'])
  })
  it('flags python in a scripts or package directory', () => {
    assert.equal(strayPython(['scripts/fix_x.py', 'packages/core/tmp.py']).length, 2)
  })
  it('allows the vendored skills tree', () => {
    assert.deepEqual(strayPython(['.claude/skills/ui-ux-pro-max/scripts/core.py']), [])
  })
  it('does not flag non-python files', () => {
    assert.deepEqual(strayPython(['scripts/check-stray-python.mjs', 'README.md']), [])
  })
  it('flags python extensions in any case and the stub and windowed variants', () => {
    assert.equal(strayPython(['tools/PATCH.PY', 'x.pyw', 'docs/patch.pyi']).length, 3)
  })
  it('flags a lane script name inside the vendored tree but not real vendored code', () => {
    assert.equal(strayPython(['.claude/skills/ui-ux-pro-max/patch_x.py']).length, 1)
    assert.deepEqual(strayPython(['.claude/skills/ui-ux-pro-max/scripts/core.py']), [])
  })
  it('allows the spec-status census by exact path and nothing beside it', () => {
    assert.deepEqual(strayPython(['scripts/spec-status-census.py']), [])
    assert.equal(strayPython(['scripts/spec-status-census.pyc']).length, 1)
    assert.equal(strayPython(['scripts/spec-status-census-v2.py']).length, 1)
  })
  it('allows the spec-13 manifest generator by exact path and nothing beside it', () => {
    assert.deepEqual(strayPython(['scripts/spec-13-manifest.py']), [])
    assert.equal(strayPython(['scripts/spec-13-manifest.pyc']).length, 1)
    assert.equal(strayPython(['scripts/spec-13-manifest-v2.py']).length, 1)
    assert.equal(strayPython(['docs/spec-13-manifest.py']).length, 1)
  })
  it('does not treat a lookalike directory as the vendored tree', () => {
    assert.equal(strayPython(['.claude/skills/ui-ux-pro-max-evil/x.py']).length, 1)
  })
  it('reads a python shebang', () => {
    assert.equal(hasPythonShebang('#!/usr/bin/env python3'), true)
    assert.equal(hasPythonShebang('#!/bin/bash'), false)
  })
})
