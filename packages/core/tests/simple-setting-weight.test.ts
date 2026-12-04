/**
 * DEF-3: the settings registry sits on the path of every route that reads a stored setting, so
 * the file that declares simple mode's row must not import the settings search (which imports the
 * whole i18n index and, with it, the Arabic catalog chunk, about 1 MB on a route that translates
 * nothing).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SIMPLE_MODE_SETTING, SIMPLE_MODE_SETTING_ID } from '../src/cognitive/simple'
import { SIMPLE_MODE_SETTING as DECLARED } from '../src/cognitive/simple-setting'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

describe('simple mode row weight', () => {
  it('is the same row from either entry', () => {
    expect(SIMPLE_MODE_SETTING).toBe(DECLARED)
    expect(SIMPLE_MODE_SETTING.id).toBe(SIMPLE_MODE_SETTING_ID)
  })

  it('is declared in a file with type-only imports', () => {
    const imports = read('../src/cognitive/simple-setting.ts')
      .split('\n')
      .filter((line) => line.startsWith('import '))
    expect(imports.length).toBeGreaterThan(0)
    for (const line of imports) expect(line).toMatch(/^import type /)
  })

  it('is what the registry imports, not the module that reaches the catalogs', () => {
    const registry = read('../src/settings/registry.ts')
    expect(registry).toContain("from '../cognitive/simple-setting'")
    expect(registry).not.toContain("from '../cognitive/simple'")
  })
})
