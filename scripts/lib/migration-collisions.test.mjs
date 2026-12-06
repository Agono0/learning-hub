import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collisionVerdict } from './migration-collisions.mjs'

const claim = (pr, draft) => ({ pr, draft, file: `${pr}.ts` })

test('the whole queue does not fail for a number two drafts claim', () => {
  // A draft cannot merge, so nothing can land from it. It is printed, not failed: making main red
  // for another lane's draft is the inherited-red problem the base verdict exists to avoid.
  const claims = new Map([
    [721, [claim(3728, true), claim(3716, true)]],
    [718, [claim(4000, false)]],
  ])
  assert.deepEqual(collisionVerdict(claims, null), { failing: [], draftOnly: [721] })
})

test('the whole queue fails once one claimant could merge', () => {
  const claims = new Map([[721, [claim(3728, true), claim(3716, false)]]])
  assert.deepEqual(collisionVerdict(claims, null), { failing: [721], draftOnly: [] })
})

test('one pull request fails for its own number whatever its draft state', () => {
  // The lane asks before review, so the draft rule must not hide it from the PR that would collide.
  const claims = new Map([
    [721, [claim(3728, true), claim(3716, true)]],
    [725, [claim(3959, true), claim(3750, true)]],
  ])
  assert.deepEqual(collisionVerdict(claims, '3959'), { failing: [725], draftOnly: [] })
})

test('one pull request with no collision fails nothing', () => {
  const claims = new Map([[721, [claim(3728, true), claim(3716, true)]]])
  assert.deepEqual(collisionVerdict(claims, '4107'), { failing: [], draftOnly: [] })
})

test('a number one pull request claims alone is not a collision', () => {
  // The map holds every claim, including the numbers only one PR has; those are the normal case.
  const claims = new Map([
    [719, [claim(4001, false)]],
    [720, [claim(4002, true)]],
  ])
  assert.deepEqual(collisionVerdict(claims, null), { failing: [], draftOnly: [] })
  assert.deepEqual(collisionVerdict(claims, '4001'), { failing: [], draftOnly: [] })
})
