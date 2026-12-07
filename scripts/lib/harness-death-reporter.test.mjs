import assert from 'node:assert/strict'
import { test } from 'node:test'
import harnessDeathReporter, {
  BUILD_HEAVY_FILES,
  formatHarnessDeathReport,
  harnessDeathOf,
} from './harness-death-reporter.mjs'

/** A test:fail event the way the runner serializes one. */
function failEvent(name, error) {
  return { type: 'test:fail', data: { name, details: { error } } }
}

async function* events(...items) {
  for (const item of items) yield item
}

test('a failure carrying "The service was stopped" is read as a harness death', () => {
  const death = harnessDeathOf({ message: 'The service was stopped', code: 'ERR_TEST_FAILURE' })
  assert.equal(death?.tool, "esbuild's service")
})

test('an ordinary assertion failure is not a harness death', () => {
  assert.equal(harnessDeathOf({ message: 'Expected 1 to equal 2', stack: 'at x' }), null)
  assert.equal(harnessDeathOf(undefined), null)
})

test('the block says it is not a verdict about the subject, and names the files that build', () => {
  const text = formatHarnessDeathReport([
    {
      name: 'the lazy registry serves the same route table',
      death: harnessDeathOf('The service was stopped'),
    },
  ])
  assert.match(text, /not because the code under test is wrong/)
  assert.match(text, /This is not a verdict about the subject/)
  for (const file of BUILD_HEAVY_FILES) assert.ok(text.includes(file), `${file} is named`)
  assert.match(text, /#5008/)
})

test('the reporter prints nothing for a run where nothing died of the harness', async () => {
  const printed = []
  for await (const chunk of harnessDeathReporter(
    events(failEvent('a real failure', { message: 'Expected 1 to equal 2' }), {
      type: 'test:pass',
    }),
  )) {
    printed.push(chunk)
  }
  assert.deepEqual(printed, [])
})

test('the reporter prints one block when a test died of the harness', async () => {
  const printed = []
  for await (const chunk of harnessDeathReporter(
    events(
      failEvent('a real failure', { message: 'Expected 1 to equal 2' }),
      failEvent('the lazy registry serves the same route table', {
        message: 'The service was stopped',
      }),
    ),
  )) {
    printed.push(chunk)
  }
  assert.equal(printed.length, 1)
  assert.match(printed[0], /harness death: 1 test\(s\)/)
  assert.match(printed[0], /the lazy registry serves the same route table/)
})

test('the sentence is found where the runner actually puts it, in the cause chain', () => {
  // What `node --test` serializes for a failing test: JSON.stringify of this loses the message,
  // because an Error's message is not enumerable, so the reader has to walk `cause`.
  const serialized = {
    code: 'ERR_TEST_FAILURE',
    failureType: 'testCodeFailure',
    cause: new Error('The service was stopped'),
  }
  assert.equal(JSON.stringify(serialized.cause), '{}')
  assert.equal(harnessDeathOf(serialized)?.tool, "esbuild's service")
})
