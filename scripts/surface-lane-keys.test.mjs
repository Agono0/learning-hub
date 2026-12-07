import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calledSurfaceKeys, deriveSurfaceLanes, stripComments } from './lib/surface-lane-keys.mjs'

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

test('a docstring that shows the shape of a call is not a call', () => {
  // The instance from #6037: a prop's docstring explains the translator by writing the call it
  // wants. Counted as a call, it failed the surface gate over a key no lane defines.
  const source = [
    '/**',
    " * `what` is already translated: pass `t('some.title')`, not a raw key.",
    ' */',
    'export function ReadOutcome({ what }: Props) {',
    "  return <p>{t('s4.el.failure.loadTitle')}</p>",
    '}',
  ].join('\n')
  assert.deepEqual(calledSurfaceKeys(source), ['s4.el.failure.loadTitle'])
})

test('a line comment is blanked, and a call on the same line still counts', () => {
  const source = [
    "// t('commented.out.line')",
    "const title = t('s4.el.failure.loadTitle') // t('commented.out.trailing')",
  ].join('\n')
  assert.deepEqual(calledSurfaceKeys(source), ['s4.el.failure.loadTitle'])
})

test('a double slash inside a string or a template is not a comment', () => {
  const source = [
    "const url = 'https://example.test/a//b'",
    'const href = `https://example.test/${id}//x`',
    "const title = t('s4.el.failure.loadTitle')",
  ].join('\n')
  assert.deepEqual(calledSurfaceKeys(source), ['s4.el.failure.loadTitle'])
})

test('a call inside a template expression is a call, and template text is not code', () => {
  const source = [
    'const line = `${t(\'s4.el.failure.loadTitle\')} // not a comment`',
    '/* t(\'commented.out.block\') */',
  ].join('\n')
  assert.deepEqual(calledSurfaceKeys(source), ['s4.el.failure.loadTitle'])
})

test('blanking keeps every line where it was', () => {
  const source = ['/**', ' * t(\'a.b\')', ' */', "const x = t('c.d')"].join('\n')
  assert.equal(stripComments(source).split('\n').length, source.split('\n').length)
  assert.deepEqual(calledSurfaceKeys(source), ['c.d'])
})
