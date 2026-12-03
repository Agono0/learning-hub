import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placeholders, placeholderDiff } from './i18n-placeholders.mjs'

// The real case this guard has to survive: a counted message that also names a
// unit. English has one/other; Arabic has six categories, so the same argument
// appears six times on the Arabic side. Comparing occurrences compared the
// branch counts and made every such message impossible to ship.
const EN = '{count, plural, one {# pack, {kb} KB} other {# packs, {kb} KB}}'
const AR_ALL_SIX =
  '{count, plural, zero {لا حزم، {kb} كيلوبايت} one {حزمة واحدة، {kb} كيلوبايت} ' +
  'two {حزمتان، {kb} كيلوبايت} few {# حزم، {kb} كيلوبايت} many {# حزمة، {kb} كيلوبايت} ' +
  'other {# حزمة، {kb} كيلوبايت}}'
const AR_ONE_BRANCH_SHORT =
  '{count, plural, zero {لا حزم} one {حزمة واحدة، {kb} كيلوبايت} ' +
  'two {حزمتان، {kb} كيلوبايت} few {# حزم، {kb} كيلوبايت} many {# حزمة، {kb} كيلوبايت} ' +
  'other {# حزمة، {kb} كيلوبايت}}'
const AR_NO_KB =
  '{count, plural, zero {لا حزم} one {حزمة واحدة} two {حزمتان} few {# حزم} ' +
  'many {# حزمة} other {# حزمة}}'

test('an argument repeated once per plural branch is one argument', () => {
  assert.deepEqual(placeholders(EN), ['count', 'kb'])
  assert.deepEqual(placeholders(AR_ALL_SIX), ['count', 'kb'])
})

test('two English branches and six Arabic branches agree', () => {
  const diff = placeholderDiff(EN, AR_ALL_SIX)
  assert.deepEqual(diff.missingInRight, [])
  assert.deepEqual(diff.onlyInRight, [])
})

test('dropping the unit from one Arabic branch still agrees', () => {
  const diff = placeholderDiff(EN, AR_ONE_BRANCH_SHORT)
  assert.deepEqual(diff.missingInRight, [])
  assert.deepEqual(diff.onlyInRight, [])
})

test('dropping the unit from every Arabic branch is a mismatch and names it', () => {
  const diff = placeholderDiff(EN, AR_NO_KB)
  assert.deepEqual(diff.missingInRight, ['kb'])
  assert.deepEqual(diff.onlyInRight, [])
})

test('an argument only the Arabic side takes is a mismatch too', () => {
  const diff = placeholderDiff('{name}', '{name}، {kb}')
  assert.deepEqual(diff.missingInRight, [])
  assert.deepEqual(diff.onlyInRight, ['kb'])
})

test('branch text is not mistaken for an argument', () => {
  // A naive /\{(\w+)/ would read "in" out of the English branch message.
  assert.deepEqual(placeholders('{count, plural, one {# pack in the bag} other {# packs}}'), [
    'count',
  ])
})

test('a select nested inside a plural still contributes its arguments', () => {
  const value =
    '{count, plural, one {{who, select, teacher {# teacher} other {# learners}}} other {# learners}}'
  assert.deepEqual(placeholders(value), ['count', 'who'])
})

test('a plain message keeps every argument it names', () => {
  assert.deepEqual(placeholders('{front} and {back}'), ['back', 'front'])
})
