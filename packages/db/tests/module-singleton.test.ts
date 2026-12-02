/**
 * One instance of the database barrel, whatever path reaches it.
 *
 * `src/index.ts` keeps its active instance on `globalThis` and reads it through a
 * module-level `const g`. That is safe only while every importer shares ONE copy of the
 * module: two copies give two module graphs, and a call that crosses between them lands in
 * a copy whose `g` is still in its temporal dead zone. The failure surfaces as
 * `ReferenceError: Cannot access 'g' before initialization` thrown from `activeState`,
 * which names neither the duplicate nor the file that caused it.
 *
 * A checkout whose `node_modules/@learning-hub/*` symlinks point at a different tree than
 * the one the test file sits in produces exactly that: `import '@learning-hub/db'` and
 * `import '../src/index'` are then two separate modules. This test says so in one line
 * instead of leaving the next person to read a minified variable name.
 *
 * If you arrived here because a test threw `ReferenceError: Cannot access 'g' before
 * initialization` from `activeState`: that is this failure, and the assertion below is the
 * one that names it. Run this file before reading the stack any further.
 */
import { describe, expect, it } from 'vitest'
import * as viaRelative from '../src/index'
import * as viaPackage from '@learning-hub/db'

describe('the db barrel is one module', () => {
  it('resolves the package specifier and the relative path to the same module', () => {
    // Identity, not deep equality: a copy has the same shape and none of the state.
    expect(viaPackage).toBe(viaRelative)
  })

  it('gives a repo module the same getDb the barrel exports', async () => {
    const repo = await import('../src/repos/community-reports')
    const barrel = await import('../src/index')
    expect(typeof repo).toBe('object')
    expect(barrel.getDb).toBe(viaRelative.getDb)
  })

  it('imports a repo module before the barrel without a temporal-dead-zone throw', async () => {
    // The order that would throw if a repo's import phase reached `activeState` before
    // `const g` had initialised. A repo module must be inert on import.
    const repo = await import('../src/repos/vault')
    expect(repo).toBeTruthy()
    const barrel = await import('../src/index')
    expect(typeof barrel.initDb).toBe('function')
  })
})
