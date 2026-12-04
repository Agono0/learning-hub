/**
 * The ratchet has to fire on the thing it exists to catch. A gate that only ever reads code that
 * passes is not a gate, so each case below plants the input rather than describing it.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogStrings,
  literalsIn,
  motionCopyFindings,
  newFindings,
} from './check-copy-literals.mjs'

const catalogs = catalogStrings()
const baseline = { 'tests/a.test.ts:1|Already baselined': 'some.key' }

test('a literal that is a live catalog string is a finding', () => {
  const [first] = [...catalogs.entries()]
  const [text, key] = first
  const src = `expect(screen.getByText('${text.replace(/'/g, "\\'")}')).toBeTruthy()\n`
  const found = newFindings('tests/a.test.ts', src, catalogs, baseline)
  assert.equal(found.length, 1)
  assert.equal(found[0].key, key)
})

test('a baselined site is not a finding, and neither is a non-catalog literal', () => {
  const src = `expect(screen.getByText('Already baselined')).toBeTruthy()\nexpect(x).toBe('a local string nobody ships')\n`
  assert.deepEqual(newFindings('tests/a.test.ts', src, catalogs, baseline), [])
})

test('the same literal at a different line is a new finding', () => {
  const [text] = [...catalogs.keys()]
  const quoted = text.replace(/'/g, "\\'")
  const baselined = { [`tests/a.test.ts:1|${text}`]: 'some.key' }
  const src = `expect(screen.getByText('${quoted}')).toBeTruthy()\n\nexpect(screen.getByText('${quoted}')).toBeTruthy()\n`
  const found = newFindings('tests/a.test.ts', src, catalogs, baselined)
  assert.equal(found.length, 1)
  assert.equal(found[0].line, 3)
})

test('comments and non-test text are not assertions', () => {
  const [text] = [...catalogs.keys()]
  const src = `// ${text}\n`
  assert.deepEqual(newFindings('tests/a.test.ts', src, catalogs, baseline), [])
})

test('literals are reported with the line they start on', () => {
  assert.deepEqual(literalsIn("const a = 'x'\nconst b = 'y'"), [
    { line: 1, text: 'x' },
    { line: 2, text: 'y' },
  ])
})

test('scene copy that claims an effect on the person is a finding, and the shipped copy is clean', async () => {
  assert.deepEqual(await motionCopyFindings(), [])
  const planted = new Map([['This scene reduces stress.', 'ambient.preset.test.body']])
  const found = await motionCopyFindings(planted)
  assert.equal(found.length, 1)
  assert.match(found[0], /ambient\.preset\.test\.body/)
})
