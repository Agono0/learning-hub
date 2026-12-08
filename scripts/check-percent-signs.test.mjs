/**
 * The percent-sign rule, driven directly.
 *
 * The rule is a regex over catalog values and its edge cases are the whole point: a sign on the
 * right of a slot, on the left, inside a multi-line value, and the two shapes that are not a
 * template at all - a sign in a value with no slot, and a slot with no sign (#3909).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { findPercentSigns } from './check-percent-signs.mjs'

const file = (text) => [{ path: 'packages/core/src/i18n/catalogs/x.ts', text }]

test('a slot followed by either sign is a template that chose its own sign', () => {
  const found = findPercentSigns(
    file(["  'a.percent': '{percent}%',", "  'b.percent': '{score}٪',"].join('\n')),
  )
  assert.deepEqual(
    found.map((f) => f.key),
    ['a.percent', 'b.percent'],
  )
})

test('a sign before the slot counts too', () => {
  const found = findPercentSigns(file("  'c.percent': '%{percent}',"))
  assert.equal(found.length, 1)
})

test('a value on the line after its key is still read', () => {
  const found = findPercentSigns(file(["  'd.percent':", "    '{done}% of the deck',"].join('\n')))
  assert.equal(found.length, 1)
})

test('a sign with no slot, and a slot with no sign, are not this rule', () => {
  const found = findPercentSigns(
    file(
      [
        "  'e.text': 'About 40% of readers stop here.',",
        "  'f.percent': 'Progress: {percent}',",
      ].join('\n'),
    ),
  )
  assert.deepEqual(found, [])
})

test('a sign next to a typed slot with a number format is a template too', () => {
  const found = findPercentSigns(file("  'g.percent': '{value, number}%',"))
  assert.equal(found.length, 1)
})
