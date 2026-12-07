/**
 * The squash-message composer: what it writes, what it removes, and that it refuses rather than
 * letting a `Co-authored-by` line reach main. No network here - `land()` is driven through
 * `composeSquashMessage` and `assertNoTrailer`, which are the parts that decide the commit.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  assertCommitIsOwner,
  assertMainUnmoved,
  assertNoTrailer,
  assertNotDraft,
  assertHeadIsFetched,
  assertSameTree,
  assertTreeChanges,
  composeSquashMessage,
  OWNER_EMAIL,
  OWNER_NAME,
  stripCoAuthors,
} from './land.mjs'

test('a trailer line is removed, whatever its case or indentation', () => {
  const message = [
    'feat(x): a subject',
    '',
    'A body line that stays.',
    'Co-authored-by: Instinct Agent <agent@instinct.com>',
    '  co-authored-by: Someone <someone@example.com>',
    'CO-AUTHORED-BY: agent <agent@local>',
    '',
  ].join('\n')
  const out = stripCoAuthors(message)
  assert.equal(out, 'feat(x): a subject\n\nA body line that stays.')
  assert.doesNotMatch(out, /co-authored-by/i)
})

test('a message with no trailer is returned as written', () => {
  const message = 'fix(y): a subject\n\nThe reasoning, with "Co-authored-by" nowhere in it.'
  assert.equal(stripCoAuthors(message), message)
})

test('the composed title names the pull request and the body joins its commits', () => {
  const message = composeSquashMessage({
    number: 4530,
    title: 'feat(schedule): the sitting report crosses as keys',
    commits: [{ commit: { message: 'one' } }, { commit: { message: 'two\n\nwith a body' } }],
  })
  assert.equal(message.title, 'feat(schedule): the sitting report crosses as keys (4530)')
  assert.equal(message.body, 'one\n\ntwo\n\nwith a body')
  assert.equal(message.stripped, 0)
})

test('stripped counts the commits that carried a trailer, not the trailer lines', () => {
  const message = composeSquashMessage({
    number: 1,
    title: 't',
    commits: [
      { commit: { message: 'a\n\nCo-authored-by: x <x@example.com>\nCo-authored-by: y <y@example.com>' } },
      { commit: { message: 'b' } },
      { commit: { message: 'c\n\nCo-authored-by: agent <agent@local>' } },
    ],
  })
  assert.equal(message.stripped, 2)
  assert.equal(message.body, 'a\n\nb\n\nc')
  assert.doesNotMatch(message.body, /co-authored-by/i)
})

test('a trailer that survives is refused, not pushed', () => {
  assert.throws(
    () => assertNoTrailer('body\nCo-authored-by: agent <agent@local>', 'the body'),
    /refusing to push/,
  )
  assert.doesNotThrow(() => assertNoTrailer('body only', 'the body'))
})

test('a subject that is itself a trailer leaves nothing to commit but the title', () => {
  const message = composeSquashMessage({
    number: 7,
    title: 'real title',
    commits: [{ commit: { message: 'Co-authored-by: agent <agent@local>' } }],
  })
  assert.equal(message.body, '')
  assert.equal(message.stripped, 1)
  assert.equal(message.title, 'real title (7)')
})

test('the two merges must agree, or nothing is pushed', () => {
  assert.doesNotThrow(() => assertSameTree('abc', 'abc'))
  assert.throws(() => assertSameTree('abc', 'def'), /not reproducible/)
})

test('a push is refused when main moved while the commit was built', () => {
  assert.doesNotThrow(() => assertMainUnmoved('aaa', 'aaa'))
  assert.throws(() => assertMainUnmoved('aaa', 'bbb'), /moved from aaa to bbb/)
})

test('the landed commit is written as the repository owner', () => {
  assert.equal(OWNER_NAME, 'Abdelrhman Mohamed')
  assert.equal(OWNER_EMAIL, '100796146+Agono0@users.noreply.github.com')
})

test('a merge commit stays out of the body, and is counted', () => {
  const message = composeSquashMessage({
    number: 4888,
    title: 'feat(cards): a sort control on the card browser, end to end',
    commits: [
      { commit: { message: 'feat(cards): a sort control on the card browser' }, parents: [{ sha: 'a' }] },
      {
        commit: { message: "Merge main into feat/cards-sort-control\n\n# Conflicts:\n#\tCardBrowser.tsx" },
        parents: [{ sha: 'a' }, { sha: 'b' }],
      },
    ],
  })
  assert.equal(message.body, 'feat(cards): a sort control on the card browser')
  assert.equal(message.merges, 1)
  assert.doesNotMatch(message.body, /Merge main into/)
})

test('a single-parent commit is not treated as a merge', () => {
  const message = composeSquashMessage({
    number: 1,
    title: 't',
    commits: [{ commit: { message: 'only one' }, parents: [{ sha: 'a' }] }],
  })
  assert.equal(message.merges, 0)
  assert.equal(message.body, 'only one')
})

test('a commit the owner wrote, with no trailer, passes the check', () => {
  const raw = [OWNER_NAME, OWNER_EMAIL, OWNER_NAME, OWNER_EMAIL, 'feat(x): a subject', '', 'A body with nothing to hide.'].join('\n')
  assert.equal(assertCommitIsOwner(raw), true)
})

test('a trailer that survived the composer stops the landing', () => {
  const raw = [OWNER_NAME, OWNER_EMAIL, OWNER_NAME, OWNER_EMAIL, 'feat(x): a subject', '', 'Co-authored-by: Ag Lok <agonoo0@users.noreply.github.com>'].join('\n')
  assert.throws(() => assertCommitIsOwner(raw), /co-author trailer/)
})

test('an author or committer address that is not the owner stops the landing', () => {
  const authorRaw = ['Somebody', 'agent@instinct.local', OWNER_NAME, OWNER_EMAIL, 'subject'].join('\n')
  assert.throws(() => assertCommitIsOwner(authorRaw), /author address/)
  const committerRaw = [OWNER_NAME, OWNER_EMAIL, 'agono-instinct', 'tkbpm1@mail.instinct.com', 'subject'].join('\n')
  assert.throws(() => assertCommitIsOwner(committerRaw), /committer address/)
})

test('a draft is refused, because a draft is the author saying not yet', () => {
  assert.throws(
    () => assertNotDraft({ number: 4773, draft: true }),
    /pull request #4773 is a draft/,
  )
})

test('a ready pull request is not refused', () => {
  assert.doesNotThrow(() => assertNotDraft({ number: 4773, draft: false }))
  assert.doesNotThrow(() => assertNotDraft({ number: 4773 }))
})

test('a draft lands only when --allow-draft says so', () => {
  assert.doesNotThrow(() => assertNotDraft({ number: 4773, draft: true }, { allowDraft: true }))
})

test('a tree identical to main is refused: the commit would describe a change it does not contain', () => {
  assert.doesNotThrow(() => assertTreeChanges('aaa111', 'bbb222', 1))
  assert.throws(() => assertTreeChanges('aaa111', 'aaa111', 4724), /nothing to land/)
})

test('land() checks the tree before it writes the commit', () => {
  const source = readFileSync(new URL('./land.mjs', import.meta.url), 'utf8')
  const guard = source.indexOf('assertTreeChanges(tree, git(')
  const commit = source.indexOf("'commit-tree'")
  assert.ok(guard > -1, 'land() does not call assertTreeChanges')
  assert.ok(commit > -1, 'land() has no commit-tree call')
  assert.ok(guard < commit, 'the tree check runs after the commit is written')
})

test('a fetched head that is not the pull request head is refused', () => {
  assert.throws(
    () => assertHeadIsFetched('a'.repeat(40), 'b'.repeat(40)),
    /the pull request head moved while landing/,
  )
})

test('the same head passes, and so does a pull request with no head reported', () => {
  assert.doesNotThrow(() => assertHeadIsFetched('a'.repeat(40), 'a'.repeat(40)))
  assert.doesNotThrow(() => assertHeadIsFetched('a'.repeat(40), undefined))
})
