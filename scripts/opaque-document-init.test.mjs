import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'

// Execute the actual injected callback, without starting Next or a browser.
for (const spec of ['leagues', 'study-session']) {
  const source = readFileSync(
    new URL(`../apps/web/tests/ui/${spec}.spec.ts`, import.meta.url),
    'utf8',
  )
  const start = source.indexOf('await context.addInitScript(')
  assert.notEqual(start, -1, `${spec}: missing init script`)
  const end = source.indexOf('\n  })', start)
  assert.notEqual(end, -1, `${spec}: missing init script terminator`)
  const callback = source.slice(start + 'await context.addInitScript('.length, end) + '\n  }'
  const run = (window) => vm.runInNewContext(`(${callback})()`, { window, DOMException })

  test(`${spec}: app documents retain onboarding dismissal`, () => {
    const writes = []
    run({ localStorage: { setItem: (...args) => writes.push(args) } })
    assert.deepEqual(writes, [['lh-onboarding-dismissed', '1']])
  })

  test(`${spec}: an opaque document cannot abort the init script`, () => {
    const window = Object.defineProperty({}, 'localStorage', {
      get() {
        throw new DOMException('Storage unavailable', 'SecurityError')
      },
    })
    assert.doesNotThrow(() => run(window))
  })

  test(`${spec}: a denied storage write is also harmless`, () => {
    assert.doesNotThrow(() =>
      run({
        localStorage: {
          setItem() {
            throw new DOMException('Storage denied', 'SecurityError')
          },
        },
      }),
    )
  })

  test(`${spec}: other errors remain visible instead of hiding a harness defect`, () => {
    const error = new DOMException('Storage full', 'QuotaExceededError')
    assert.throws(
      () =>
        run({
          localStorage: {
            setItem: () => {
              throw error
            },
          },
        }),
      (actual) => actual === error,
    )
    const unexpected = new Error('Unexpected harness failure')
    assert.throws(
      () =>
        run({
          localStorage: {
            setItem: () => {
              throw unexpected
            },
          },
        }),
      (actual) => actual === unexpected,
    )
  })
}
