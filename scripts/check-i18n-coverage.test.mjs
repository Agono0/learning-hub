/**
 * The coverage instrument's two claims (#2457).
 *
 * 1. It counts strings, not calls: a file with one translator call and many English strings must
 *    score by its strings. Counting calls is what made eight studios read as translated.
 * 2. The committed baseline matches the tree. If a studio grows English copy without the baseline
 *    being updated, this test is the thing that says so.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { main, measure, table } from './check-i18n-coverage.mjs'

function fixture(source) {
  const file = join(mkdtempSync(join(tmpdir(), 'i18n-coverage-')), 'FixtureStudio.tsx')
  writeFileSync(file, source)
  return file
}

test('a studio is scored by its English strings, not by its translator calls', () => {
  const file = fixture(`
    export function A() {
      const t = (k) => k
      return (
        <div aria-label="Studio settings">
          <h1>Counterfactual reasoning</h1>
          <p>Choose the branch that changes the outcome</p>
          <button>{t('save')}</button>
        </div>
      )
    }
  `)
  const measured = measure(file)

  assert.equal(measured.calls, 1)
  assert.ok(measured.strings >= 3, `expected at least 3 strings, got ${measured.strings}`)
})

test('a translated string is not counted as untranslated', () => {
  const file = fixture(`
    export function B() {
      const t = (k) => k
      return <div aria-label={t('a11y.label')}>{t('title')}</div>
    }
  `)

  assert.equal(measure(file).strings, 0)
})

test('the committed baseline matches the tree', () => {
  assert.ok(table().length > 0)
  assert.equal(main([]), 0)
})
