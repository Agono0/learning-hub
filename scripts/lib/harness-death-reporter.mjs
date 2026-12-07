/**
 * A `node --test` reporter that names a harness death as a harness death (#5008).
 *
 * `scripts/hub-worker-lazy-registry.test.mjs` builds three esbuild bundles and peaks around 1.17 GB
 * on a 1993 MB box. When another process that also builds is resident at the same moment, esbuild's
 * service dies and the file fails with `The service was stopped` - a sentence that reads like a
 * defect in the lazy registry and is not one. Two copies of that file started together reproduce it:
 * one passes 4/0 and the other fails 2/2 with that message.
 *
 * This reporter adds nothing to a normal run. When a failure carries the sentence it prints one
 * block that says the harness died, names the files that build, and points at the follow-up. It does
 * not change the exit status: a harness death is still a failed run, and pretending otherwise would
 * be the same lie in the other direction.
 *
 * The files that build, and why: `scripts/hub-worker-lazy-registry.test.mjs` (three esbuild bundles
 * through `scripts/lib/hub-worker-bundle.mjs`) and `scripts/check-jsx-entities.test.mjs` (esbuild
 * for the JSX parse check). Anything else that imports esbuild belongs on this list.
 *
 * Serialising those files inside `check:tooling` is the real fix and is deliberately not done here:
 * that command is one `node --test` invocation shared by every lane, and changing it is a behaviour
 * change rather than a reporter. It is named as the follow-up in the block this prints.
 */

/** The sentences that mean the harness died rather than the subject failing. */
export const HARNESS_DEATH_SIGNATURES = [
  { pattern: /The service was stopped/, tool: "esbuild's service" },
  { pattern: /JavaScript heap out of memory|ENOMEM/, tool: 'the process heap' },
]

/** The files in `check:tooling` that build bundles, so they cannot share a box with each other. */
export const BUILD_HEAVY_FILES = [
  'scripts/hub-worker-lazy-registry.test.mjs',
  'scripts/check-jsx-entities.test.mjs',
]

/**
 * Every message, stack and code in an error and its `cause` chain, as one string.
 *
 * `JSON.stringify` is not enough: the runner serializes a failing test as
 * `{code: 'ERR_TEST_FAILURE', failureType: 'testCodeFailure', cause: {}}` because an `Error`'s
 * message is not enumerable, so the sentence that says the harness died is the one part a naive
 * read loses. This walks the chain instead.
 */
function errorText(error, depth = 0) {
  if (!error || depth > 5) return ''
  if (typeof error === 'string') return error
  if (typeof error !== 'object') return String(error)
  return [
    error.message,
    error.stack,
    error.code,
    error.failureType,
    errorText(error.cause, depth + 1),
  ]
    .filter((part) => typeof part === 'string')
    .join('\n')
}

/** The harness death a serialized test failure carries, or null when it carries none. */
export function harnessDeathOf(error) {
  if (!error) return null
  const text = errorText(error)
  return HARNESS_DEATH_SIGNATURES.find((signature) => signature.pattern.test(text)) ?? null
}

/** The block printed when at least one test died of the harness. Pure, so it can be tested. */
export function formatHarnessDeathReport(deaths) {
  const tools = [...new Set(deaths.map((entry) => entry.death.tool))]
  return [
    '',
    `harness death: ${deaths.length} test(s) failed because ${tools.join(' and ')} stopped, not because the code under test is wrong.`,
    ...deaths.map((entry) => `  - ${entry.name}`),
    '',
    '  This is not a verdict about the subject. These files build bundles and peak above 1.1 GB:',
    ...BUILD_HEAVY_FILES.map((file) => `  - ${file}`),
    '  Run them one at a time, and check the box has room before reading a failure here as a defect.',
    '  Follow-up (#5008): serialise the files that build inside check:tooling so this cannot happen.',
    '',
  ].join('\n')
}

/** `node --test --test-reporter=./scripts/lib/harness-death-reporter.mjs ...` */
export default async function* harnessDeathReporter(source) {
  const deaths = []
  for await (const event of source) {
    if (event?.type !== 'test:fail') continue
    const death = harnessDeathOf(event.data?.details?.error)
    if (death) deaths.push({ name: event.data?.name ?? '(unnamed test)', death })
  }
  if (deaths.length === 0) return
  yield formatHarnessDeathReport(deaths)
}
