/**
 * The install's own scope answers to two spellings while the backfill is pending (#8304).
 *
 * `null` is what a writer taking `writeScope`'s answer stores; `'local'` is what the reading and
 * exam scope helpers still answer. They are one scope, and a reader that tests for one of them
 * misses every row written in the other - which is why the question has one predicate and every
 * reader asks it.
 */
import { describe, expect, it } from 'vitest'
import { isInstallScope, LOCAL_WORKSPACE_ID } from '../src/repos/plans-usage'

describe('isInstallScope', () => {
  it('is true for both spellings of the install scope', () => {
    expect(isInstallScope(null)).toBe(true)
    expect(isInstallScope(LOCAL_WORKSPACE_ID)).toBe(true)
    expect(isInstallScope(undefined)).toBe(true)
  })

  it('is false for a tenant workspace, including one whose id merely starts like the sentinel', () => {
    expect(isInstallScope('ws-atlas')).toBe(false)
    expect(isInstallScope('local-workspace')).toBe(false)
    expect(isInstallScope('')).toBe(false)
  })
})
