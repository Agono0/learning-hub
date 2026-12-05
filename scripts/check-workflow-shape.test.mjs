// The workflow shape scanner, driven on workflows written for each case. Each of the five classes
// has one that must fail; the rest hold the scanner to not over-reporting and to not passing on
// nothing. Run: node --test scripts/check-workflow-shape.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scanWorkflow } from './check-workflow-shape.mjs'

const known = { scripts: new Set(['check:members', 'test']), deps: new Set(['next', 'vitest']) }
const rules = (text, k = known) => scanWorkflow(text, k).map((f) => f.rule)

const GOOD = `name: ci
on: push
jobs:
  changes:
    runs-on: ubuntu-latest
    outputs:
      code: \${{ steps.plan.outputs.code }}
    steps:
      - id: plan
        run: echo "code=true" >> "$GITHUB_OUTPUT"
  gate:
    needs: [changes]
    if: needs.changes.outputs.code == 'true'
    runs-on: ubuntu-latest
    steps:
      - run: npm run check:members
`

test('a well-formed workflow passes', () => {
  assert.deepEqual(scanWorkflow(GOOD, known), [])
})

test('class 1: needs.<job> naming a job the file does not define', () => {
  const text = GOOD.replace(
    "needs.changes.outputs.code == 'true'",
    "needs.chnages.outputs.code == 'true'",
  )
  assert.deepEqual(rules(text), ['needs-unknown-job'])
})

test('class 2: needs.<job>.outputs.<name> that the job does not declare', () => {
  const text = GOOD.replace('needs.changes.outputs.code', 'needs.changes.outputs.empty')
  assert.deepEqual(rules(text), ['needs-unknown-output'])
})

test('class 3: steps.<id>.outputs.<name> naming a step id the job does not have', () => {
  const text = GOOD.replace('steps.plan.outputs.code', 'steps.planner.outputs.code')
  assert.deepEqual(rules(text), ['steps-unknown-id'])
})

test('class 4: an expression that opens and never closes, and one that closes without opening', () => {
  assert.deepEqual(rules(GOOD.replace('outputs.code }}', 'outputs.code')), ['unclosed-expression'])
  assert.deepEqual(rules(GOOD.replace('${{ steps', 'steps')), ['unclosed-expression'])
})

test('class 5: a run line naming an npm script that no package.json defines', () => {
  const text = GOOD.replace('npm run check:members', 'npm run check:nothing')
  assert.deepEqual(rules(text), ['run-unknown-script'])
})

test('class 5: a block run with a missing script is found on its own line, past flags', () => {
  const text = GOOD.replace(
    '      - run: npm run check:members',
    '      - run: |\n          set -e\n          npm run --silent check:ghost -- --flag',
  )
  const found = scanWorkflow(text, known)
  assert.equal(found.length, 1)
  assert.equal(found[0].rule, 'run-unknown-script')
  assert.match(found[0].message, /check:ghost/)
  assert.equal(text.split('\n')[found[0].line - 1].trim(), 'npm run --silent check:ghost -- --flag')
})

test('a dependency name is a binary, not a missing script', () => {
  const text = GOOD.replace('npm run check:members', 'bun run next build')
  assert.deepEqual(scanWorkflow(text, known), [])
  // npm run only runs scripts, so the same name through npm is a missing script.
  assert.deepEqual(rules(GOOD.replace('npm run check:members', 'npm run next')), [
    'run-unknown-script',
  ])
})

test('a comment that mentions a run line or a bad reference is not scanned', () => {
  const text = GOOD.replace(
    '    steps:\n      - run:',
    '    steps:\n      # run: npm run check:ghost, and needs.nobody.outputs.x, and ${{ never closed\n      - run:',
  )
  assert.deepEqual(scanWorkflow(text, known), [])
})

test('a workflow with no jobs fails rather than passing on nothing', () => {
  assert.deepEqual(rules('name: empty\non: push\n'), ['no-jobs'])
  assert.deepEqual(rules(''), ['no-jobs'])
})
