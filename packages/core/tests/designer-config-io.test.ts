import { describe, expect, it } from 'vitest'
import type { SettingFieldSpec } from '../src/designer/forms'
import {
  CONFIG_JSON_LIMIT_BYTES,
  exportConfig,
  importConfig,
  viewConfig,
} from '../src/designer/config-io'

const schema: SettingFieldSpec[] = [
  { key: 'title', type: 'string', label: 'Title' },
  { key: 'columns', type: 'number', label: 'Columns', min: 1, max: 6 },
  { key: 'density', type: 'enum', label: 'Density', options: [{ value: 'calm', label: 'Calm' }] },
]

const current = { title: 'Reading list', columns: 3, density: 'calm' }

describe('inspecting and importing a config (DSG-605)', () => {
  it('shows the config pretty printed', () => {
    const view = viewConfig({ title: 'A' })
    expect(view.json).toBe('{\n  "title": "A"\n}')
    expect(view.truncated).toBe(false)
  })

  it('caps a large config and says it was cut', () => {
    const view = viewConfig({ title: 'x'.repeat(CONFIG_JSON_LIMIT_BYTES) })
    expect(view.truncated).toBe(true)
    expect(new TextEncoder().encode(view.json).length).toBeLessThan(CONFIG_JSON_LIMIT_BYTES + 16)
  })

  it('refuses a prototype key and names its path', () => {
    const result = importConfig('{"__proto__": {"polluted": true}}', schema, current)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.issues[0].path).toBe('__proto__')
    expect(result.issues[0].expected).toBe('a plain value')
  })

  it('refuses a nested constructor key', () => {
    const result = importConfig('{"title": "A", "nested": {"constructor": 1}}', schema, current)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.issues.map((issue) => issue.path)).toContain('nested.constructor')
  })

  it('refuses text that is not JSON, and JSON that is not an object', () => {
    expect(importConfig('{oops', schema, current)).toEqual({
      ok: false,
      issues: [{ path: '', expected: 'json' }],
    })
    expect(importConfig('[1,2]', schema, current)).toEqual({
      ok: false,
      issues: [{ path: '', expected: 'object' }],
    })
  })

  it('names the field and the type it expected when a value does not fit', () => {
    const result = importConfig('{"columns": 99, "density": "loud"}', schema, current)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.issues).toEqual([
      { path: 'columns', expected: 'number' },
      { path: 'density', expected: 'enum' },
    ])
  })

  it('refuses a key this widget does not have', () => {
    const result = importConfig('{"nope": 1}', schema, current)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.issues[0]).toEqual({ path: 'nope', expected: 'a setting this widget has' })
  })

  it('reports what changed before anything is applied', () => {
    const result = importConfig('{"title": "Read later", "columns": 3}', schema, current)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.changed).toEqual(['title'])
    expect(result.unchanged).toEqual(['columns'])
  })

  it('leaves fetched data out of an export', () => {
    const text = exportConfig({ ...current, 'fetched.rows': [1, 2, 3] })
    expect(text).not.toContain('fetched')
    expect(JSON.parse(text)).toEqual(current)
  })
})
