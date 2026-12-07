/**
 * The inline-catalog cases: what a translator call's argument list declares, and for whom.
 *
 * The shape that made this necessary is a test that defines `bare.space` and `bare.leading` on one
 * line and asks for them on the next, so the rules that matter are that a one-line catalog is read,
 * that an object literal outside the call is not, and that a key one file declares does not answer
 * for another file that asks for it without declaring it.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  inlineCatalogKeys,
  inlineDefinesKeyForEverySite,
  surfaceCoversEverySite,
} from './lib/i18n-inline-catalog.mjs'

describe('inlineCatalogKeys', () => {
  it('reads a catalog written on one line, keys and all', () => {
    const source =
      "const t = createTranslator({ ar: { 'bare.space': '{percent} %', 'bare.leading': '%{percent}', folded: FOLDED } })"
    assert.deepEqual([...inlineCatalogKeys(source)], ['bare.space', 'bare.leading'])
  })

  it('reads a catalog spread over several lines, in double quotes too', () => {
    const source = [
      'const t = makeTranslator({',
      '  en: {',
      '    "k.count": "Count",',
      "    'k.name': 'Name',",
      '  },',
      '})',
    ].join('\n')
    assert.deepEqual([...inlineCatalogKeys(source)], ['k.count', 'k.name'])
  })

  it('does not read an object literal outside the call', () => {
    const source = [
      "const CATALOG = { 'not.a.key': 'x' }",
      "const t = createTranslator({ ar: { 'yes.key': 'y' } })",
    ].join('\n')
    assert.deepEqual([...inlineCatalogKeys(source)], ['yes.key'])
  })

  it('ignores a call whose parenthesis never closes, so its keys stay findings', () => {
    assert.equal(inlineCatalogKeys("createTranslator({ ar: { 'a.b': 'x' }").size, 0)
  })

  it('keeps a nested call in the argument list from cutting the scan short', () => {
    const source = "const t = createTranslator({ ar: withFallback({ 'a.b': 'x' }) })"
    assert.deepEqual([...inlineCatalogKeys(source)], ['a.b'])
  })

  it('drops values that are not keys', () => {
    const source = "createTranslator({ ar: { 'a.b': '{percent} %', name: 'plain sentence here' } })"
    assert.deepEqual([...inlineCatalogKeys(source)], ['a.b'])
  })
})

describe('inlineDefinesKeyForEverySite', () => {
  const inlineKeys = new Map([
    ['a.test.ts', new Set(['k.count'])],
    ['b.test.ts', new Set(['k.count'])],
  ])

  it('answers for a file that declares the key', () => {
    assert.equal(inlineDefinesKeyForEverySite('k.count', ['a.test.ts'], inlineKeys), true)
  })

  it('does not answer for a sibling that asks for the key without declaring it', () => {
    assert.equal(
      inlineDefinesKeyForEverySite('k.count', ['a.test.ts', 'c.test.ts'], inlineKeys),
      false,
    )
  })
})

describe('surfaceCoversEverySite', () => {
  const surfaceKeys = new Map([['ui/studio', new Set(['studio.title'])]])
  const fileDirs = new Map([
    ['ui/studio/View.tsx', new Set(['ui/studio'])],
    ['tests/studio.test.ts', new Set(['tests', 'ui/studio'])],
    ['tests/other.test.ts', new Set(['tests'])],
  ])

  it('covers a file beside the catalog and a file that imports it', () => {
    const sites = ['ui/studio/View.tsx', 'tests/studio.test.ts']
    assert.equal(surfaceCoversEverySite('studio.title', sites, fileDirs, surfaceKeys), true)
  })

  it('does not cover a site that neither sits beside nor imports the catalog', () => {
    const sites = ['ui/studio/View.tsx', 'tests/other.test.ts']
    assert.equal(surfaceCoversEverySite('studio.title', sites, fileDirs, surfaceKeys), false)
  })

  it('does not cover a key the catalog does not declare', () => {
    assert.equal(
      surfaceCoversEverySite('studio.nope', ['ui/studio/View.tsx'], fileDirs, surfaceKeys),
      false,
    )
  })
})
