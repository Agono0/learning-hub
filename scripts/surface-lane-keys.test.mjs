import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calledSurfaceKeys, deriveSurfaceLanes } from './lib/surface-lane-keys.mjs'

const key = 's4.el.failure.loadTitle'
const lanes = new Map([
  [key, ['s4-english-leftovers']],
  ['other.literal', ['literal-lane']],
])

test('a stale literal-only exclusion cannot strip a currently called lane', () => {
  const called = calledSurfaceKeys("opts.t('s4.el.failure.loadTitle', { what: noun })")
  assert.deepEqual(
    deriveSurfaceLanes(new Set([key]), called, lanes, [], ['s4-english-leftovers']),
    ['s4-english-leftovers'],
  )
})

test('literal-only lanes stay excluded until a call needs them; eager lanes stay excluded', () => {
  assert.deepEqual(
    deriveSurfaceLanes(new Set(['other.literal']), new Set(), lanes, [], ['literal-lane']),
    [],
  )
  assert.deepEqual(
    deriveSurfaceLanes(new Set([key]), new Set([key]), lanes, ['s4-english-leftovers']),
    [],
  )
})

test('a lane the manifest already names stays when only a literal mentions it', () => {
  assert.deepEqual(
    deriveSurfaceLanes(
      new Set(['other.literal']),
      new Set(),
      lanes,
      [],
      ['literal-lane'],
      ['literal-lane'],
    ),
    ['literal-lane'],
  )
  assert.deepEqual(
    deriveSurfaceLanes(new Set(['other.literal']), new Set(), lanes, [], ['literal-lane'], []),
    [],
  )
})

test('a hyphenated or underscored namespace names its lane', () => {
  // A lane tag is written with hyphens (`bil-integrity`, `s5-rv5x-importer`) and a key namespace
  // follows its tag, so the first segment has to allow one. While it did not, these keys named no
  // lane: a surface could paint a lane's keys and never be asked to carry it, and no subset module
  // could be generated for that lane.
  const hyphenated = 'bil-integrity.seller.error'
  const underscored = 'multi_select.contains_all'
  const map = new Map([
    [hyphenated, ['bil-integrity']],
    [underscored, ['l13-a2-databases']],
  ])
  assert.deepEqual(deriveSurfaceLanes(new Set(), new Set([hyphenated, underscored]), map, []), [
    'bil-integrity',
    'l13-a2-databases',
  ])
})

test('a called key without the gate key shape names no lane', () => {
  const map = new Map([['Billing.integrity', ['bil-integrity']]])
  assert.deepEqual(deriveSurfaceLanes(new Set(), new Set(['Billing.integrity']), map, []), [])
  assert.deepEqual(deriveSurfaceLanes(new Set(), new Set(['noNamespace']), map, []), [])
})

test('both quote styles, camelCase, and member calls use the gate call syntax', () => {
  assert.deepEqual(
    [...calledSurfaceKeys(`opts.t('${key}', {}); t("other.literal"); const x = 'not.a.call'`)],
    [key, 'other.literal'],
  )
})

// Deletable control: removing calledLanes.has(lane) from deriveSurfaceLanes makes the first
// regression return [] again, recreating the src/lib lane removal without needing the full app.

test('repeated calls stay countable and scans do not share regex state', () => {
  const source = `t('${key}'); t('${key}');`
  assert.deepEqual(calledSurfaceKeys(source), [key, key])
  assert.deepEqual(calledSurfaceKeys(source), [key, key])
})

test('a key shown inside a docstring is not a call', () => {
  // #6037: ReadOutcome's docstring said "pass `t('some.title')`, not a raw key", and the scan counted
  // `some.title` as a key the component called. The fix on the table was to delete the explanation.
  const source = [
    '/**',
    " * `what` is already translated: pass `t('some.title')`, not a raw key.",
    ' */',
    `export function ReadOutcome() { return t('${key}') }`,
  ].join('\n')
  assert.deepEqual(calledSurfaceKeys(source), [key])
})

test('a line comment and a block comment are skipped, and the real calls around them are not', () => {
  const source = `t('${key}') // t('commented.out')\n/* t('block.commented') */\nt("other.literal")`
  assert.deepEqual(calledSurfaceKeys(source), [key, 'other.literal'])
})

test('text inside a template literal is not read as a call', () => {
  assert.deepEqual(calledSurfaceKeys("const doc = `pass t('some.title') instead`"), [])
})

test('a glob in a string is not the start of a block comment', () => {
  // The reason this is a scanner and not a regex: `/*` inside a glob string opens nothing, and a
  // stripper that thought it did would swallow the call that follows.
  const source = `const glob = 'apps/**/*.ts'\nt('${key}')`
  assert.deepEqual(calledSurfaceKeys(source), [key])
})

test('an apostrophe in JSX text does not open a string and hide the call after it', () => {
  const source = `export function X() {\n  return <p>Don't stop {t('${key}')}</p>\n}`
  assert.deepEqual(calledSurfaceKeys(source), [key])
})

// #7472: a key the call names through a ternary or a file-local literal map is a key the generator
// already collects. The derivation has to read the same file the same way, or a surface keeps a
// lane's keys and loses the lane from its manifest.
const demoLanes = new Map([
  ['demo.alpha', ['demo']],
  ['demo.beta', ['demo']],
])

test('a key chosen by a ternary names its lane', () => {
  const called = calledSurfaceKeys("t(kind === 'a' ? 'demo.alpha' : 'demo.beta')")
  assert.deepEqual(called.sort(), ['demo.alpha', 'demo.beta'])
  assert.deepEqual(deriveSurfaceLanes(new Set(), called, demoLanes, []), ['demo'])
})

test('a key read out of a file-local literal map names its lane', () => {
  const source = [
    "const LABELS = { a: 'demo.alpha', b: 'demo.beta' }",
    'export function Panel({ kind }) { return <p>{t(LABELS[kind])}</p> }',
  ].join('\n')
  const called = calledSurfaceKeys(source)
  assert.deepEqual(called.sort(), ['demo.alpha', 'demo.beta'])
  assert.deepEqual(deriveSurfaceLanes(new Set(), called, demoLanes, []), ['demo'])
})

test('a resolved value that is not a catalog key invents no lane', () => {
  const source = [
    "const LABELS = { a: 'not a key', b: 'demo.alpha' }",
    'export function Panel({ kind }) { return <p>{t(LABELS[kind])}</p> }',
  ].join('\n')
  const called = calledSurfaceKeys(source)
  assert.deepEqual(deriveSurfaceLanes(new Set(), called, demoLanes, []), ['demo'])
  assert.deepEqual(deriveSurfaceLanes(new Set(), new Set(['not a key']), demoLanes, []), [])
})
