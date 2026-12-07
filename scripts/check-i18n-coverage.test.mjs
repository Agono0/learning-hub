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

test('a string carrying an HTML entity is counted', () => {
  const file = fixture('<p>Save &amp; close</p>')

  assert.ok(measure(file).strings >= 1)
})

test('the tail of a sentence after an inline element is counted', () => {
  const file = fixture(`<p>{t('head')} <strong>{t('term')}</strong> continues past the tag</p>`)

  assert.ok(measure(file).strings >= 1)
})

test('a sentence with an interpolated value is counted', () => {
  const file = fixture('<span>Deck ({count} Cards)</span>')

  assert.ok(measure(file).strings >= 1)
})

test('the committed baseline matches the tree', () => {
  assert.ok(table().length > 0)
  assert.equal(main([]), 0)
})
