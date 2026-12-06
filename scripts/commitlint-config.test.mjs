// Run: node --test scripts/commitlint-config.test.mjs
// Guards the merge-bookkeeping ignore in commitlint.config.mjs: the callback
// receives the raw commit message STRING, so a property access there
// (commit.subject) fails silently and the ignore never fires.
// Dependency-free on purpose: the CI plan job runs this without node_modules,
// so @commitlint/load / @commitlint/lint are unavailable. Importing the config
// directly is also exactly what proves the raw-string contract.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import config, { noCoAuthorBy } from '../commitlint.config.mjs'

const ignores = config.ignores ?? []
const isIgnored = (message) => ignores.some((fn) => fn(message))

test('a hand-written "merge:" subject is ignored', () => {
  assert.equal(isIgnored('merge: bring main into feat/x'), true)
})

test('a hand-written "merge(" subject is ignored', () => {
  assert.equal(isIgnored('merge(main): sync'), true)
})

test('match is case-insensitive and uses only the header line', () => {
  assert.equal(isIgnored('Merge: sync\n\nbody line'), true)
})

test('an unknown type is NOT ignored (type-enum still fails it)', () => {
  assert.equal(isIgnored('bogus: something'), false)
})

test('an overlong header is NOT ignored', () => {
  assert.equal(isIgnored(`feat: ${'x'.repeat(120)}`), false)
})

test('header-max-length stays a hard error at 100', () => {
  assert.deepEqual(config.rules['header-max-length'], [2, 'always', 100])
})

// ─── the co-author ban ────────────────────────────────────────────────────────
// The owner banned crediting a placeholder co-author after one landed as a
// contributor. The rule has to fail on ANY Co-authored-by line, whatever name
// follows, because the next variant will not say "Instinct Agent".

const coAuthorRule = config.plugins?.[0]?.rules?.['no-co-authored-by']
const lintCoAuthor = (message) => coAuthorRule({ raw: message })

test('the co-author rule is wired as a hard error', () => {
  assert.deepEqual(config.rules['no-co-authored-by'], [2, 'always'])
})

test('a message with the Instinct trailer is REJECTED', () => {
  const message =
    'feat(capture): a share sheet\n\nThe body explains the change.\n\nCo-authored-by: Instinct Agent <agent@instinct.com>'
  assert.equal(noCoAuthorBy({ raw: message }), false)
  const [valid, why] = lintCoAuthor(message)
  assert.equal(valid, false)
  assert.match(why, /co-author/)
})

test('a message with ANY other co-author name is REJECTED', () => {
  for (const name of [
    'Some One <someone@example.com>',
    'Copilot <noreply@github.com>',
    'Ahmed <ahmed@example.com>',
    'placeholder',
  ]) {
    const message = `fix(core): tighten a check\n\nBody.\n\nCo-authored-by: ${name}`
    assert.equal(noCoAuthorBy({ raw: message }), false, name)
    assert.equal(lintCoAuthor(message)[0], false, name)
  }
})

test('the trailer is caught in the body as well as the footer, and in any case', () => {
  assert.equal(noCoAuthorBy({ raw: 'feat: x\n\nco-authored-by: A <a@b.c>\n\nmore body' }), false)
  assert.equal(noCoAuthorBy({ raw: 'feat: x\n\nCO-AUTHORED-BY: A <a@b.c>' }), false)
  assert.equal(noCoAuthorBy({ raw: 'feat: x\n\n  Co-Authored-By: A <a@b.c>' }), false)
})

test('a clean message passes, including one that mentions the words in prose', () => {
  assert.equal(noCoAuthorBy({ raw: 'feat: x\n\nBody with no trailer.' }), true)
  assert.equal(lintCoAuthor('feat: x')[0], true)
  assert.equal(
    noCoAuthorBy({ raw: 'docs: explain the ban\n\nWe never add a Co-authored-by line.' }),
    true,
  )
})

test('a pull-request body is not a commit message, and prose about the trailer passes', () => {
  // The rule reads commit messages. A PR body that reports who authored what, or that describes the
  // ban in words, is not a trailer and must never fail it: #4106 was flagged on a body that does not
  // contain the words at all, so the object being read was wrong, not the pattern.
  const body = [
    '31 failures: 20 authored by `Agono-TOKENMAXXING`, 3 by `Instinct Agent <agent@instinct.local>`,',
    '8 owner-authored with committer `x <a@b.c>`.',
    'We never add a Co-authored-by line.',
  ].join('\n')
  assert.equal(noCoAuthorBy({ raw: body }), true)
  // The same words inside a commit message body are still prose, not a trailer.
  assert.equal(noCoAuthorBy({ raw: `docs: explain the ban\n\n${body}` }), true)
})

test('a real trailer fails wherever prose about it sits', () => {
  const prose = 'We never add a Co-authored-by line.'
  assert.equal(
    noCoAuthorBy({ raw: `docs: explain the ban\n\n${prose}\n\nCo-authored-by: A <a@b.c>` }),
    false,
  )
  assert.equal(
    lintCoAuthor(`docs: explain the ban\n\n${prose}\n\nco-authored-by: A <a@b.c>`)[0],
    false,
  )
})

test('the rule reads the raw message, not a parsed field', () => {
  // A parsed object without `raw` must not crash the hook: an empty read passes
  // rather than throwing, and the commit-msg path always supplies raw.
  assert.equal(noCoAuthorBy({}), true)
  assert.equal(noCoAuthorBy({ raw: undefined }), true)
})
