/**
 * The within-file duplicate-key check's own cases (#6243).
 *
 * The rule it lives or dies by: a name bound twice inside one object literal is the defect that
 * broke the catalog program, and a name bound once in each of two literals is ordinary catalog
 * shape. Getting those the wrong way round makes the gate either red on every lane file or blind to
 * the thing it exists for. Both directions are tested on the pure function the gate calls.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { duplicateKeysInSource } from './lib/i18n-duplicate-keys.mjs'

describe('duplicateKeysInSource', () => {
  it('reports a key bound twice in one object literal, which is TS1117', () => {
    const text = [
      'export const lane = {',
      "  'a.one': 'x',",
      "  'a.two': 'y',",
      "  'a.one': 'z',",
      '}',
      '',
    ].join('\n')
    assert.deepEqual(duplicateKeysInSource(text), [{ key: 'a.one', count: 2, line: 1 }])
  })

  it('reports an identifier key bound twice', () => {
    const text = ['export const lane = {', '  home: 1,', '  home: 2,', '}', ''].join('\n')
    assert.deepEqual(duplicateKeysInSource(text), [{ key: 'home', count: 2, line: 1 }])
  })

  it('does not report the same name bound once in each of two literals', () => {
    const text = [
      'export const lane = {',
      "  'a.one': 'x',",
      '}',
      'export const other = {',
      "  'a.one': 'y',",
      '}',
      '',
    ].join('\n')
    assert.deepEqual(duplicateKeysInSource(text), [])
  })

  it('does not report a nested literal repeating its parent name', () => {
    const text = [
      'export const lane = {',
      "  'a.one': 'x',",
      '  nested: {',
      "    'a.one': 'y',",
      '  },',
      '}',
      '',
    ].join('\n')
    assert.deepEqual(duplicateKeysInSource(text), [])
  })

  it('ignores computed names and spreads, which bind no literal key twice', () => {
    const text = [
      'const k = "a.one"',
      'export const lane = {',
      '  [k]: 1,',
      '  ...extra,',
      "  'a.two': 2,",
      '}',
      '',
    ].join('\n')
    assert.deepEqual(duplicateKeysInSource(text), [])
  })

  it('reports the line of the literal, not of the file', () => {
    const text = [
      '// header',
      '// header',
      'export const lane = {',
      "  'a.one': 1,",
      "  'a.one': 2,",
      '}',
      '',
    ].join('\n')
    assert.deepEqual(duplicateKeysInSource(text), [{ key: 'a.one', count: 2, line: 3 }])
  })
})
