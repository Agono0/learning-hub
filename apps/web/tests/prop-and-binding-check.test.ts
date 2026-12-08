/**
 * The tree binds every component it renders, and passes only props those components declare.
 *
 *   node scripts/check-prop-names.mjs
 *
 * Two defects on this repo were invisible to every other gate: thirteen `<Button size="sm">` call
 * sites whose prop did not exist, and two pages rendering components they never imported. Both are
 * the same shape - a name that looks right, does nothing, and cannot fail a test that mocks what is
 * broken. This runs the check as the user runs it and asserts it comes back clean, so a new
 * occurrence fails here as well as in the script. The second case is the mechanism rather than the
 * tree: the tree passes with the check working or with the check blind, so the case that proves the
 * check can see a props type declared in another file needs a fixture of its own.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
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

  /**
   * The case the check used to skip in silence: a component whose props type is an interface declared
   * in another file, and a call site passing an attribute that interface does not declare. The guard
   * that was meant to skip only *incomplete* chains skipped every one of them, so this reported
   * nothing and the gate passed having judged nothing.
   *
   * A fixture rather than the tree, because the tree says nothing about the mechanism: it can pass
   * with the check working or with the check blind.
   */
  it('judges a props type declared in another file', () => {
    const root = mkdtempSync(join(tmpdir(), 'prop-names-'))
    mkdirSync(join(root, 'apps/web/src'), { recursive: true })
    writeFileSync(
      join(root, 'apps/web/src/Button.tsx'),
      [
        'export interface ButtonProps {',
        "  size?: 'sm' | 'md'",
        '}',
        '',
        'export function Button(props: ButtonProps) {',
        '  return <button data-size={props.size} />',
        '}',
        '',
      ].join('\n'),
    )
    writeFileSync(
      join(root, 'apps/web/src/Page.tsx'),
      [
        "import { Button } from './Button'",
        '',
        'export function Page() {',
        '  return <Button variantn="x" />',
        '}',
        '',
      ].join('\n'),
    )

    const run = spawnSync(process.execPath, ['scripts/check-prop-names.mjs', root], {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
    // The attribute is not in `ButtonProps`, so the call site has to be reported and the run has to
    // fail; a clean exit here is the guard skipping the type again.
    expect(run.stdout).toContain('variantn')
    expect(run.status).toBe(1)
  }, 120_000)
})
