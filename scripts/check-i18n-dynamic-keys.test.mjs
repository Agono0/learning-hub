/**
 * The dynamic-key ratchet's own cases: what a template names, and which calls count as dynamic.
 *
 * The generator reads a template's head as a namespace, so the one rule that matters is that the
 * stem ends at a dot - `studios.repr.tier.` must never match `studios.repr.tiered.`, or a surface
 * would ship a neighbour's keys and the gate would be quiet about it.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findDynamicKeyCalls, templateKeyStem } from './lib/i18n-key-args.mjs'
import { nextDynamicKeyBaseline } from './lib/i18n-dynamic-keys-baseline.mjs'

describe('templateKeyStem', () => {
  it('names the namespace a template paints from, ending at a dot', () => {
    assert.deepEqual(templateKeyStem('studios.repr.tier.${tier}'), {
      kind: 'prefix',
      value: 'studios.repr.tier.',
    })
    assert.deepEqual(templateKeyStem('admin.health.row.${id}.state'), {
      kind: 'prefix',
      value: 'admin.health.row.',
    })
  })

  it('cuts a head with no trailing dot back to its last dot, so it cannot swallow a neighbour', () => {
    const spec = templateKeyStem('studios.repr.tier${n}')
    assert.deepEqual(spec, { kind: 'prefix', value: 'studios.repr.' })
    assert.ok(!'studios.repr.tiered.1'.startsWith('studios.repr.tier.'))
  })

  it('reads a template with no substitution as a literal key, and names nothing without a dot', () => {
    assert.deepEqual(templateKeyStem('publish.open'), { kind: 'key', value: 'publish.open' })
    assert.equal(templateKeyStem('${a}.${b}'), null)
    assert.equal(templateKeyStem('${a}'), null)
    assert.equal(templateKeyStem(''), null)
  })
})

describe('findDynamicKeyCalls', () => {
  it('counts a call whose key is not a literal, in each shape', () => {
    const calls = findDynamicKeyCalls(
      [
        "t('literal.key')",
        "t(one ? 'a.key' : 'b.key')",
        't(`publish.${x}`)',
        't(someVariable)',
        't(MAP[kind])',
        "t.t('other.key')",
      ].join('\n'),
    )
    assert.equal(calls.length, 4)
    assert.deepEqual(
      calls.map((c) => c.shape),
      ['ternary', 'template', 'variable', 'expression'],
    )
  })

  it('ignores a call in a comment or inside a string', () => {
    const source = [
      "// t(fromAComment)",
      '/* t(alsoInAComment) */',
      "const label = 'call t(insideAString) please'",
      "t('real.key')",
    ].join('\n')
    assert.equal(findDynamicKeyCalls(source).length, 0)
  })

  it('reads a multi-line argument and a second argument without losing the call', () => {
    const calls = findDynamicKeyCalls("t(\n  key,\n  { count: 2 },\n)")
    assert.equal(calls.length, 1)
    assert.equal(calls[0].argument.split('\n')[0], 'key,')
  })

  it('does not count an adapter that hands a child its own translator', () => {
    // PageWorkspace passed this exact line to 43 children. The key is the child's own literal, so the
    // adapter is a prop, not a dynamic site, and counting it measured the prop.
    const source = [
      'const a = <BackupPlanPanel t={(key, params) => translator.t(key, params)} />',
      'const b = <SyncStatusBar t={(key) => t(key)} />',
    ].join('\n')
    assert.equal(findDynamicKeyCalls(source).length, 0)
  })

  it('still counts an adapter whose parameter list carries a generic', () => {
    // A generic is not parsed: splitting `Record<string, number>` on commas would guess wrong, so the
    // rule stays off rather than guessing. The site counts, which is the safe direction.
    const source = '(key: string, params?: Record<string, number>) => translator.t(key, params)'
    assert.equal(findDynamicKeyCalls(source).length, 1)
  })

  it('still counts a template, a concatenation and a computed key inside an adapter', () => {
    // The exemption is a direct forward and nothing else: anything that builds a key stays counted.
    const source = [
      'const a = (key) => t(`publish.${key}`)',
      "const b = (key) => t('publish.' + key)",
      'const c = (key) => t(key.toUpperCase())',
      'const d = (key, n) => t(key, { count: n })',
    ].join('\n')
    assert.deepEqual(
      findDynamicKeyCalls(source).map((call) => call.shape),
      ['template', 'expression', 'expression', 'expression'],
    )
  })

  it('counts a concatenation even when it starts with a literal', () => {
    // `t('publish.' + state)` used to pass as a literal because the test was `startsWith("'")`. The
    // generator sees a literal and nothing else, so this is exactly the population the ratchet is for.
    assert.equal(findDynamicKeyCalls("t('publish.' + state)").length, 1)
    assert.equal(findDynamicKeyCalls("t('publish.open', { count: 2 })").length, 0)
  })
})
/**
 * The one field --update must not lose. A ceiling whose sentence is gone is a number nobody can
 * argue with, and the sentence is the only part of the baseline that cannot be re-measured.
 */
describe('nextDynamicKeyBaseline', () => {
  const measured = {
    total: 1585,
    byShape: { expression: 670, template: 547, variable: 188, ternary: 180 },
    filesWithFindings: 609,
    today: '2026-12-07',
    command: 'node scripts/check-i18n-dynamic-keys.mjs --update',
    scope: 'apps/web/app, apps/web/src, packages (tests excluded)',
  }

  it('carries the reason from the baseline it replaces', () => {
    const next = nextDynamicKeyBaseline({
      ...measured,
      previous: { ceiling: 1575, reason: 'the count grew because variables became templates' },
    })
    assert.equal(next.reason, 'the count grew because variables became templates')
    assert.equal(next.ceiling, 1585)
  })

  it('writes no reason key when the file it replaces had none', () => {
    assert.ok(!('reason' in nextDynamicKeyBaseline({ ...measured, previous: { ceiling: 1575 } })))
    assert.ok(!('reason' in nextDynamicKeyBaseline({ ...measured, previous: null })))
    assert.ok(!('reason' in nextDynamicKeyBaseline({ ...measured, previous: { reason: '   ' } })))
  })

  it('takes every measured field from this run, never from the old file', () => {
    const next = nextDynamicKeyBaseline({
      ...measured,
      previous: {
        ceiling: 1575,
        measuredAt: '2020-01-01',
        byShape: { variable: 9 },
        filesWithFindings: 1,
        reason: 'still true',
      },
    })
    assert.equal(next.ceiling, 1585)
    assert.equal(next.measuredAt, '2026-12-07')
    assert.deepEqual(next.byShape, measured.byShape)
    assert.equal(next.filesWithFindings, 609)
    assert.equal(next.reason, 'still true')
  })

  it('keeps the reason when the update path runs over a fixture that has one', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dynamic-keys-baseline-'))
    const fixture = join(dir, 'baseline.json')
    writeFileSync(
      fixture,
      JSON.stringify(
        {
          ceiling: 1,
          measuredAt: '2020-01-01',
          command: 'node scripts/check-i18n-dynamic-keys.mjs --update',
          scope: 'stale',
          reason: 'why the ceiling moved',
          byShape: { variable: 1 },
          filesWithFindings: 0,
        },
        null,
        2,
      ),
    )
    const script = join(dirname(fileURLToPath(import.meta.url)), 'check-i18n-dynamic-keys.mjs')
    const run = spawnSync(process.execPath, [script, '--update'], {
      env: { ...process.env, I18N_DYNAMIC_KEYS_BASELINE: fixture },
      encoding: 'utf8',
    })
    assert.equal(run.status, 0, run.stderr)
    const written = JSON.parse(readFileSync(fixture, 'utf8'))
    assert.equal(written.reason, 'why the ceiling moved')
    assert.ok(written.ceiling > 1, 'the ceiling is re-measured, not carried')
    assert.notEqual(written.measuredAt, '2020-01-01')
    assert.match(run.stdout, /reason carried forward/)
  })
})
