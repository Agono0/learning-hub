/**
 * The ratchet has to fire on the thing it exists to catch. A gate that only ever reads code that
 * passes is not a gate, so each case below plants the input rather than describing it.
 */
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogStrings,
  literalsIn,
  motionCopyFindings,
  newFindings,
  siteKey,
  staleEntries,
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

test('a catalog string inside a block comment is not an assertion', () => {
  const catalog = new Map([['{n}', 's39.dfp.v.cores']])
  const src = [
    '/**',
    ' * The Arabic sentence is an ICU plural on `{n}`: it counts the failures.',
    ' */',
    'const x = 1',
  ].join('\n')
  assert.deepEqual(newFindings('tests/a.test.ts', src, catalog, {}), [])
})

test('a bare status word is not copy, even when it equals a catalog value', () => {
  const catalog = new Map([['failed', 'reliability.nightlyFailed']])
  const src = "const run = { lastRunStatus: 'failed' }\n"
  assert.deepEqual(newFindings('tests/a.test.ts', src, catalog, {}), [])
})

test('a placeholder standing alone is not copy', () => {
  const catalog = new Map([['{n}', 's39.dfp.v.cores']])
  const src = "expect(fmt('{n}')).toBe('{n}')\n"
  assert.deepEqual(newFindings('tests/a.test.ts', src, catalog, {}), [])
})

test('a placeholder with words around it is copy and still trips', () => {
  const catalog = new Map([['{n} due', 'x.y']])
  const src = "expect(screen.getByText('{n} due')).toBeTruthy()\n"
  const found = newFindings('tests/a.test.ts', src, catalog, {})
  assert.equal(found.length, 1)
  assert.equal(found[0].text, '{n} due')
})

test('a real sentence still trips after the shape exemptions', () => {
  const sentence = 'You can take this exam as many times as you like.'
  const catalog = new Map([[sentence, 'l9.exam.limit.none']])
  const src = `expect(t).toContain('${sentence}')\n`
  assert.equal(newFindings('tests/a.test.ts', src, catalog, {}).length, 1)
})

test('a baseline entry whose literal left its test file is slack', () => {
  const dir = mkdtempSync(join(tmpdir(), 'copy-slack-'))
  writeFileSync(join(dir, 'a.test.ts'), "expect(text).toBe('Save the deck')\n")
  const catalogs = new Map([
    ['Save the deck', 'deck.save'],
    ['Close the deck', 'deck.close'],
  ])
  const baseline = {
    'a.test.ts:1|Save the deck': 'deck.save',
    'a.test.ts:9|Close the deck': 'deck.close',
    'b.test.ts:1|Save the deck': 'deck.save',
  }
  assert.deepEqual(staleEntries(baseline, catalogs, dir), [
    'a.test.ts:9|Close the deck',
    'b.test.ts:1|Save the deck',
  ])
})

test('a literal the catalog no longer owns is slack even while the test still types it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'copy-slack-'))
  writeFileSync(join(dir, 'a.test.ts'), "expect(text).toBe('Save the deck')\n")
  const catalogs = new Map([['Close the deck', 'deck.close']])
  assert.deepEqual(staleEntries({ 'a.test.ts:1|Save the deck': 'deck.save' }, catalogs, dir), [
    'a.test.ts:1|Save the deck',
  ])
})

test('a literal that moved down its file is not slack', () => {
  const dir = mkdtempSync(join(tmpdir(), 'copy-slack-'))
  writeFileSync(join(dir, 'a.test.ts'), "\n\nexpect(text).toBe('Save the deck')\n")
  const catalogs = new Map([['Save the deck', 'deck.save']])
  assert.deepEqual(staleEntries({ 'a.test.ts:1|Save the deck': 'deck.save' }, catalogs, dir), [])
})

test('a reworded catalog value keeps the entry when the test follows it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'copy-slack-'))
  writeFileSync(join(dir, 'a.test.ts'), "expect(text).toBe('Save the deck now')\n")
  const entries = new Map([['Save the deck now', { file: 'cat/deck.ts', key: 'deck.save' }]])
  assert.deepEqual(
    staleEntries({ 'cat/deck.ts:deck.save|a.test.ts': 'deck.save' }, entries, dir),
    [],
  )
})

test('a catalog key that is gone, or a test that stopped asserting it, is slack', () => {
  const dir = mkdtempSync(join(tmpdir(), 'copy-slack-'))
  writeFileSync(join(dir, 'a.test.ts'), "expect(text).toBe('Save the deck')\n")
  const entries = new Map([['Save the deck', { file: 'cat/deck.ts', key: 'deck.save' }]])
  const baseline = {
    'cat/deck.ts:deck.save|a.test.ts': 'deck.save',
    'cat/deck.ts:deck.gone|a.test.ts': 'deck.gone',
    'cat/deck.ts:deck.save|b.test.ts': 'deck.save',
  }
  assert.deepEqual(staleEntries(baseline, entries, dir), [
    'cat/deck.ts:deck.gone|a.test.ts',
    'cat/deck.ts:deck.save|b.test.ts',
  ])
})

test('a finding is keyed on the catalog pair, not on the rendered text', () => {
  const entries = new Map([['Save the deck', { file: 'cat/deck.ts', key: 'deck.save' }]])
  const src = "expect(text).toBe('Save the deck')\n"
  const found = newFindings('a.test.ts', src, entries, {})
  assert.equal(found.length, 1)
  assert.equal(found[0].key, 'deck.save')
  assert.equal(
    siteKey(entries.get('Save the deck'), 'a.test.ts'),
    'cat/deck.ts:deck.save|a.test.ts',
  )
  assert.deepEqual(
    newFindings('a.test.ts', src, entries, { 'cat/deck.ts:deck.save|a.test.ts': 'x' }),
    [],
  )
})

// The 50 entries `--migrate-keys` could not map (#3751) were rendered forms of templates, not
// catalog values: the gate never matched them, so they were slack. Each is resolved by hand in
// copy-literal-rendered-forms.json. This keeps the resolution true: the catalog key must still
// exist and the test file must still type the rendered text (or fragment of it).
test('every hand-resolved rendered form still names a live catalog key and a live test line', async () => {
  const { readFileSync, existsSync } = await import('node:fs')
  const { catalogEntries, REPO } = await import('./check-copy-literals.mjs')
  const ledger = JSON.parse(
    readFileSync(join(REPO, 'scripts/copy-literal-rendered-forms.json'), 'utf8'),
  )
  const pairs = new Set([...catalogEntries().values()].map((h) => `${h.file}:${h.key}`))
  const bad = []
  for (const [site, pair] of Object.entries(ledger)) {
    const bar = site.indexOf('|')
    const file = site.slice(0, bar)
    const text = site.slice(bar + 1)
    if (!pairs.has(pair)) bad.push(`${site}: catalog key ${pair} is gone`)
    else if (!existsSync(join(REPO, file))) bad.push(`${site}: test file is gone`)
    else if (!readFileSync(join(REPO, file), 'utf8').includes(text))
      bad.push(`${site}: no longer typed`)
  }
  assert.deepEqual(bad, [])
})
