/**
 * The dynamic-key ratchet's own cases: what a template names, and which calls count as dynamic.
 *
 * The generator reads a template's head as a namespace, so the one rule that matters is that the
 * stem ends at a dot - `studios.repr.tier.` must never match `studios.repr.tiered.`, or a surface
 * would ship a neighbour's keys and the gate would be quiet about it.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { findDynamicKeyCalls, templateKeyStem } from './lib/i18n-key-args.mjs'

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
})
