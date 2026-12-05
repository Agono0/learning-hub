/**
 * The tree binds every component it renders, and passes only props those components declare.
 *
 *   node scripts/check-prop-names.mjs
 *
 * Two defects on this repo were invisible to every other gate: thirteen `<Button size="sm">` call
 * sites whose prop did not exist, and two pages rendering components they never imported. Both are
 * the same shape - a name that looks right, does nothing, and cannot fail a test that mocks what is
 * broken. This runs the check as the user runs it and asserts it comes back clean, so a new
 * occurrence fails here as well as in the script.
 */
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')

describe('prop and binding check', () => {
  it('reports no undeclared prop and no unbound jsx tag', () => {
    const output = execFileSync(process.execPath, ['scripts/check-prop-names.mjs'], {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
    expect(output).toContain('0 hit(s)')
    expect(output).toContain('unbound jsx tags: 0')
    expect(output).toContain('ok: every call site passes props its component declares')
  }, 120_000)
})
