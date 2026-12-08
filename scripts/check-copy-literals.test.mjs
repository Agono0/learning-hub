/**
 * The ratchet has to fire on the thing it exists to catch. A gate that only ever reads code that
 * passes is not a gate, so each case below plants the input rather than describing it.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogEntries,
  catalogStrings,
  englishTemplates,
  isCopyShaped,
  literalsIn,
  motionCopyFindings,
  wordingCopyFindings,
  newFindings,
  siteKey,
  staleEntries,
  defaultBase,
  uncomparableRange,
  resolveRange,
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

test('shell copy that promises a date is a finding, and the shipped copy is clean', async () => {
  assert.deepEqual(await wordingCopyFindings(), [])
  const planted = new Map([
    ['Coming soon. Embeds the 3D timer.', 'settings.world.integration.focusEmbedded.hint'],
    ['Planned now: 25 min', 'c4.scene.extend.planned'],
  ])
  const found = await wordingCopyFindings(planted)
  assert.equal(found.length, 1)
  assert.match(found[0], /settings\.world\.integration\.focusEmbedded\.hint/)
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

test('two catalog entries that share an English value are both live, not one live and one stale', () => {
  // The map a caller builds by value keeps only the last descriptor, so the older pair vanishes from
  // it. That is what made this gate report a live entry as stale, and the documented remedy for a
  // stale line is to delete it - so this case is a gate deleting its own finding.
  const dir = mkdtempSync(join(tmpdir(), 'copy-shared-'))
  mkdirSync(join(dir, 'packages/core/src/i18n/catalogs'), { recursive: true })
  writeFileSync(
    join(dir, 'packages/core/src/i18n/catalogs/x.ts'),
    "export const en = {\n  'a.older': 'Same words',\n  'a.newer': 'Same words',\n}\n",
  )
  writeFileSync(join(dir, 'a.test.ts'), "expect(text).toBe('Same words')\n")
  const byValue = new Map([
    ['Same words', { file: 'packages/core/src/i18n/catalogs/x.ts', key: 'a.newer' }],
  ])
  const baseline = {
    'packages/core/src/i18n/catalogs/x.ts:a.older|a.test.ts': 'a.older',
    'packages/core/src/i18n/catalogs/x.ts:a.newer|a.test.ts': 'a.newer',
  }
  assert.deepEqual(staleEntries(baseline, byValue, dir), [])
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

// A test asserts what the user reads, so a rendering of a template is a copy literal too (#3941).
import { execFileSync } from 'node:child_process'
import { buildRenderedIndex, isTestTitle, renderedHit } from './lib/copy-templates.mjs'
import { GateError, changedTestLines, diffRange } from './check-copy-literals.mjs'

const tpl = (value, pair = 'cat.ts:some.key') => buildRenderedIndex([{ pair, value }])

test('a rendering of a template is found, with its plural forms', () => {
  assert.equal(
    renderedHit(tpl('The last backup was {days} days ago.'), 'The last backup was 21 days ago.')
      .pair,
    'cat.ts:some.key',
  )
  const plural = tpl('{count, plural, one {# page links to both} other {# pages link to both}}')
  assert.ok(renderedHit(plural, '1 page links to both'))
  assert.ok(renderedHit(plural, '2 pages link to both'))
})

test('the blind spots stay blind: a fragment, a short template, a test title', () => {
  assert.equal(
    renderedHit(tpl('The last backup was {days} days ago.'), 'backup was 21 days'),
    undefined,
  )
  assert.equal(renderedHit(tpl('{n} items'), '3 items in the list'), undefined)
  assert.equal(renderedHit(tpl('{n} rows'), '3 rows'), undefined)
  assert.ok(
    isTestTitle(
      "  it('The last backup was 21 days ago.', () => {",
      'The last backup was 21 days ago.',
    ),
  )
})

test('a tie between two templates is not a finding', () => {
  const idx = buildRenderedIndex([
    { pair: 'a.ts:one', value: 'Saved {n} changes to disk' },
    { pair: 'b.ts:two', value: 'Saved {m} changes to disk' },
  ])
  assert.equal(renderedHit(idx, 'Saved 4 changes to disk'), undefined)
})

test('newFindings reports a new rendering and honours the baseline key', () => {
  const rendered = tpl('The last backup was {days} days ago.')
  const src = "expect(html).toContain('The last backup was 21 days ago.')\n"
  const found = newFindings('tests/x.test.ts', src, new Map(), {}, undefined, rendered)
  assert.equal(found.length, 1)
  assert.equal(found[0].key, 'some.key')
  assert.equal(
    newFindings(
      'tests/x.test.ts',
      src,
      new Map(),
      { 'cat.ts:some.key|tests/x.test.ts': 'some.key' },
      undefined,
      rendered,
    ).length,
    0,
  )
})

test('--base HEAD sees the working tree, and an unreachable base fails loudly', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-'))
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.email', 'a@b.c')
  git('config', 'user.name', 'n')
  mkdirSync(join(dir, 'packages/core/tests'), { recursive: true })
  writeFileSync(join(dir, 'packages/core/tests/a.test.ts'), 'export {}\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  writeFileSync(join(dir, 'packages/core/tests/a.test.ts'), "export {}\nconst x = 'added'\n")
  const changed = changedTestLines('HEAD', dir)
  assert.deepEqual([...changed.get('packages/core/tests/a.test.ts')], [2])
  assert.throws(() => changedTestLines('no-such-ref', dir), GateError)
})

test('a base that resolves to HEAD on a clean tree is refused, because the range would be empty', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-clean-'))
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.email', 'a@b.c')
  git('config', 'user.name', 'n')
  writeFileSync(join(dir, 'a.txt'), 'one\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  assert.match(
    uncomparableRange(diffRange('HEAD', dir), dir),
    /cannot verify against HEAD: it resolves to HEAD and the working tree is clean/,
  )
})

test('on the base branch with a clean tree the base becomes the last commit (#6624)', () => {
  // On `main`, `origin/main` is HEAD, so the default range is empty and the gate could never
  // report. The last commit is the change worth reading, and it is a real comparison.
  const dir = mkdtempSync(join(tmpdir(), 'cl-onmain-'))
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.email', 'a@b.c')
  git('config', 'user.name', 'n')
  writeFileSync(join(dir, 'a.txt'), 'one\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  writeFileSync(join(dir, 'a.txt'), 'two\n')
  git('add', '.')
  git('commit', '-q', '-m', 'two')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  assert.equal(defaultBase(dir), 'HEAD^')
  // A dirty tree keeps the base the caller meant: the working-tree comparison is not empty.
  writeFileSync(join(dir, 'a.txt'), 'three\n')
  assert.equal(defaultBase(dir), 'origin/main')
})

test('a base that resolves to HEAD is still compared when the working tree has a change', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-dirty-'))
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.email', 'a@b.c')
  git('config', 'user.name', 'n')
  mkdirSync(join(dir, 'packages/core/tests'), { recursive: true })
  writeFileSync(join(dir, 'packages/core/tests/a.test.ts'), 'export {}\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  writeFileSync(join(dir, 'packages/core/tests/a.test.ts'), "export {}\nconst x = 'added'\n")
  assert.equal(uncomparableRange(diffRange('HEAD', dir), dir), null)
  assert.deepEqual([...changedTestLines('HEAD', dir).get('packages/core/tests/a.test.ts')], [2])
})

test('a base that is a real commit is never refused, however clean the tree', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-first-'))
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.email', 'a@b.c')
  git('config', 'user.name', 'n')
  writeFileSync(join(dir, 'a.txt'), 'one\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  const first = git('rev-parse', 'HEAD').toString().trim()
  writeFileSync(join(dir, 'a.txt'), 'two\n')
  git('commit', '-q', '-am', 'two')
  assert.equal(uncomparableRange(diffRange(first, dir), dir), null)
})

test('the range a run compares is named: base, merge base and HEAD (#3944)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-range-'))
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.email', 'a@b.c')
  git('config', 'user.name', 'n')
  writeFileSync(join(dir, 'a.txt'), 'one\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  const first = git('rev-parse', 'HEAD').toString().trim()
  writeFileSync(join(dir, 'a.txt'), 'two\n')
  git('commit', '-q', '-am', 'two')
  const head = git('rev-parse', 'HEAD').toString().trim()

  assert.deepEqual(diffRange(first, dir), {
    base: first,
    baseSha: first,
    mergeBase: first,
    head,
    worktree: false,
  })
  assert.deepEqual(diffRange('HEAD', dir), {
    base: 'HEAD',
    baseSha: head,
    mergeBase: head,
    head,
    worktree: true,
  })
  assert.throws(() => diffRange('no-such-ref', dir), GateError)
})

test('the baseline can only shrink: every entry counts against the ceiling', async () => {
  const { BASELINE_CEILING, BASELINE_PATH } = await import('./check-copy-literals.mjs')
  const { readFileSync } = await import('node:fs')
  const total = Object.keys(JSON.parse(readFileSync(BASELINE_PATH, 'utf8'))).length
  assert.ok(total <= BASELINE_CEILING)
})

test('--seed-rendered refuses to run on a baseline that has entries', async () => {
  const { execFileSync } = await import('node:child_process')
  let out = ''
  try {
    out = execFileSync(
      'node',
      ['scripts/check-copy-literals.mjs', '--seed-rendered', '--base', 'HEAD'],
      {
        encoding: 'utf8',
        cwd: join(import.meta.dirname, '..'),
      },
    )
  } catch (error) {
    out = String(error.stdout)
  }
  assert.match(out, /taken once/)
})

// --migrate-keys reports how many baseline entries it had to drop, and used to exit 0 while doing
// it, so a migration that lost 50 entries read as a clean one (#3941). The baseline is a path so
// this runs the real CLI against a fixture instead of the tree's own file.
const runMigrate = (baselinePath) => {
  try {
    return {
      code: 0,
      out: execFileSync(
        'node',
        ['scripts/check-copy-literals.mjs', '--migrate-keys', '--baseline', baselinePath],
        { encoding: 'utf8', cwd: join(import.meta.dirname, '..') },
      ),
    }
  } catch (error) {
    return { code: error.status, out: String(error.stdout) }
  }
}

test('--migrate-keys exits non-zero when an entry cannot be mapped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-migrate-'))
  const baseline = join(dir, 'baseline.json')
  writeFileSync(
    baseline,
    JSON.stringify({ 'tests/a.test.ts:1|a literal no catalog carries': 'some.key' }),
  )
  const { code, out } = runMigrate(baseline)
  assert.equal(code, 1)
  assert.match(out, /1 could not be mapped/)
  assert.match(out, /unmapped: tests\/a\.test\.ts:1\|a literal no catalog carries/)
})

test('--migrate-keys exits 0 when every entry maps to a catalog key', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-migrate-ok-'))
  const baseline = join(dir, 'baseline.json')
  const [text] = [...catalogs.keys()]
  writeFileSync(
    baseline,
    JSON.stringify({ [`packages/core/tests/a.test.ts:1|${text}`]: 'some.key' }),
  )
  const { code, out } = runMigrate(baseline)
  assert.equal(code, 0)
  assert.match(out, /migrated 1 entries to catalog keys/)
})

// A piece of a rendering, and a regex over one, are copy literals too (#3941).
test('a fragment of a rendering is found, and one that is mostly argument is not', async () => {
  const { fragmentHit, MIN_FIXED } = await import('./lib/copy-templates.mjs')
  const idx = buildRenderedIndex([
    { pair: 'cat.ts:overdue', value: 'Overdue by {days} days. Pay now to keep the course.' },
  ])
  assert.equal(fragmentHit(idx, 'Overdue by 3 days').pair, 'cat.ts:overdue')
  // The argument is more than 40% of the literal: a sentence the test invented around one value.
  assert.equal(fragmentHit(idx, '3 days'), undefined)
  // Under MIN_FIXED fixed characters, the same floor a whole rendering has to clear.
  const thin = buildRenderedIndex([{ pair: 'cat.ts:thin', value: '{n} items' }])
  assert.equal(fragmentHit(thin, '3 items'), undefined)
  assert.ok(MIN_FIXED >= 12)
})

test('a regex literal over catalog copy is read as a fragment', async () => {
  const { fragmentHit, regexText } = await import('./lib/copy-templates.mjs')
  const idx = buildRenderedIndex([
    { pair: 'cat.ts:overdue', value: 'Overdue by {days} days. Pay now to keep the course.' },
  ])
  const text = regexText('^Overdue by \\d+ days\\.$')
  assert.equal(fragmentHit(idx, text).pair, 'cat.ts:overdue')
  assert.ok(!text.includes('^') && !text.includes('$'))
})

test('literalsIn returns a regex literal next to the string literals', () => {
  const found = literalsIn('expect(screen.getByText(/Overdue by \\d+ days/)).toBeTruthy()\n')
  const regex = found.find((f) => f.regex)
  assert.ok(regex)
  assert.equal(regex.raw, '/Overdue by \\d+ days/')
})

test('newFindings reports a fragment assertion, keyed on the catalog pair', () => {
  const rendered = tpl('Overdue by {days} days. Pay now to keep the course.')
  const src = "expect(row).toContain('Overdue by 3 days')\n"
  const found = newFindings('tests/x.test.ts', src, new Map(), {}, undefined, rendered)
  assert.equal(found.length, 1)
  assert.equal(found[0].key, 'some.key')
  assert.equal(
    newFindings(
      'tests/x.test.ts',
      src,
      new Map(),
      { 'cat.ts:some.key|tests/x.test.ts': 'some.key' },
      undefined,
      rendered,
    ).length,
    0,
  )
})

test('a surface string module is indexed beside the shared catalogs', async () => {
  const { englishTemplates } = await import('./check-copy-literals.mjs')
  const root = mkdtempSync(join(tmpdir(), 'cl-surface-'))
  mkdirSync(join(root, 'packages/core/src/i18n/catalogs'), { recursive: true })
  mkdirSync(join(root, 'apps/web/src/components/pages'), { recursive: true })
  writeFileSync(
    join(root, 'apps/web/src/components/pages/aliases-strings.ts'),
    "export const ALIAS_STRINGS = {\n  en: {\n    title: 'Other names for this page',\n    limit: 'Up to {n} other names for one page.',\n  },\n  ar: {\n    title: 'أسماء أخرى لهذه الصفحة',\n  },\n}\n",
  )
  const values = englishTemplates(root).map((e) => e.value)
  assert.ok(values.includes('Up to {n} other names for one page.'))
  assert.ok(values.includes('Other names for this page'))
  assert.ok(!values.some((v) => /[\u0600-\u06FF]/.test(v)))
})

// A literal has to look like copy before it is compared with anything (#3941).
test('the shape floor drops a punctuation-only literal', () => {
  assert.equal(isCopyShaped('*'), false)
  assert.equal(isCopyShaped('%'), false)
  assert.equal(isCopyShaped(', '), false)
})

test('the shape floor drops a single short word', () => {
  assert.equal(isCopyShaped('Continue'), false)
  assert.equal(isCopyShaped('Settings'), false)
  assert.equal(isCopyShaped('Continue?'), false)
})

test('the shape floor keeps a single long token with a letter in it', () => {
  assert.equal(isCopyShaped('Notifications'), true)
  assert.equal(isCopyShaped('Notifications!'), true)
})

test('the shape floor keeps a two-word phrase', () => {
  assert.equal(isCopyShaped('Overdue by'), true)
  assert.equal(isCopyShaped('No backup yet'), true)
})

test('the shape floor keeps a fragment assertion', () => {
  const rendered = tpl('Overdue by {days} days. Pay now to keep the course.')
  const found = newFindings(
    'tests/x.test.ts',
    "expect(row).toContain('Overdue by 3 days')\n",
    new Map(),
    {},
    undefined,
    rendered,
  )
  assert.equal(found.length, 1)
})

/**
 * The baseline is a ceiling on this tree, not a record of what the matcher once saw. When a land
 * narrows what counts as copy (`isCopyShaped`), every entry the narrower matcher can no longer reach
 * becomes allowance a later regression spends without this check noticing, and the failure surfaces
 * on the next person's PR instead of the change that caused it: 75e81378b did exactly that to two
 * entries, and #5330 and #5520 went red without touching them.
 *
 * So the tree is asserted here as it stands. This fails on the commit that orphans an entry, which is
 * the commit that should fix it, rather than on the next one to re-run the gate.
 */
test('no baselined entry is unreachable under the current matcher', () => {
  const file = join(dirname(fileURLToPath(import.meta.url)), 'copy-literal-baseline.json')
  const real = JSON.parse(readFileSync(file, 'utf8'))
  const stale = staleEntries(
    real,
    catalogEntries(),
    undefined,
    buildRenderedIndex(englishTemplates()),
  )
  assert.deepEqual(
    stale,
    [],
    `baselined entries the matcher can no longer reach: ${stale.join(', ')}. ` +
      'Prune them in the land that narrowed the matcher: node scripts/check-copy-literals.mjs --prune',
  )
})

test('on a clean checkout whose base is HEAD, the run compares the commit HEAD just received', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-main-'))
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.email', 'a@b.c')
  git('config', 'user.name', 'n')
  mkdirSync(join(dir, 'packages/core/tests'), { recursive: true })
  writeFileSync(join(dir, 'packages/core/tests/a.test.ts'), 'export {}\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  // The commit main just received: this is the change the gate has to be able to see on main.
  writeFileSync(join(dir, 'packages/core/tests/a.test.ts'), "export {}\nconst x = 'landed'\n")
  git('add', '.')
  git('commit', '-q', '-m', 'two')

  const resolved = resolveRange('HEAD', { root: dir })
  assert.match(
    resolved.note ?? '',
    /resolves to HEAD and the working tree is clean, so this run compares the commit HEAD just received/,
  )
  assert.equal(uncomparableRange(resolved.range, dir), null, 'the fallback range is comparable')
  assert.deepEqual(
    [...changedTestLines(resolved.base, dir, resolved.range).get('packages/core/tests/a.test.ts')],
    [2],
    'the fallback reads the commit HEAD just received, not the whole history',
  )
})

test('a root commit still refuses: with no parent there is genuinely nothing to compare', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cl-root-'))
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' })
  git('init', '-q')
  git('config', 'user.email', 'a@b.c')
  git('config', 'user.name', 'n')
  writeFileSync(join(dir, 'a.txt'), 'one\n')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  const resolved = resolveRange('HEAD', { root: dir })
  assert.equal(resolved.note, null)
  assert.match(uncomparableRange(resolved.range, dir) ?? '', /comparison range is empty/)
})

test('a file that does not parse is reported as a syntax error, not as a copy finding', async () => {
  const { syntaxErrors } = await import('./check-copy-literals.mjs')
  // The shape that was misread as a copy finding: a bare apostrophe inside a single-quoted string.
  const broken = await syntaxErrors(
    "describe('the page's own footnotes', () => {})\n",
    'footnotes-export.test.ts',
  )
  expect(broken.length).toBeGreaterThan(0)
  expect(broken[0].line).toBe(1)
  const clean = await syntaxErrors(
    "describe('the page own footnotes', () => {})\n",
    'footnotes-export.test.ts',
  )
  expect(clean).toEqual([])
})
