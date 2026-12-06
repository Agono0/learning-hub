import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { describe, it } from 'node:test'

/**
 * The reach gate has to see a chain that leaves `apps/web`, because that is where the bytes come from.
 * Measured 2026-12-05: zod reached 255 of 264 routes through `@learning-hub/core`'s own modules while
 * the gate reported no zod finding at all, since only `apps/web` was indexed and a file that is not
 * indexed reads as having no imports. #2089.
 *
 * One run answers both questions: `--strict` exits 0 only when every finding is accepted in the
 * baseline (so the gate is usable on a PR), and the report has to name a core module as the shortest
 * chain (so the gate is not passing by being blind).
 */
describe('check-perf-budget', () => {
  it('names a core module as the shortest chain and passes on the accepted tree', () => {
    const out = execFileSync(process.execPath, ['scripts/check-perf-budget.mjs', '--strict'], {
      encoding: 'utf8',
      cwd: new URL('..', import.meta.url).pathname,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    assert.match(out, /zod \(direct/, 'zod has to be reported as a finding')
    assert.match(
      out,
      /apps\/web\/app\/boards\/page\.tsx -> packages\/core\/src\/boards\.ts/,
      'the shortest chain has to cross into packages/core/src',
    )
    assert.doesNotMatch(out, /^FAIL /m, 'an accepted finding must not fail the gate')
  })
})
