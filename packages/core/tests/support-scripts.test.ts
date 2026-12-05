import { describe, expect, it } from 'vitest'
import {
  SUPPORT_ERROR_CODES,
  SUPPORT_SCRIPTS,
  SUPPORT_SCRIPT_VERSION,
  scriptCoverage,
  scriptFor,
} from '../src/support/scripts'

describe('support scripts', () => {
  it('has a script for every code and no orphan script', () => {
    const coverage = scriptCoverage()
    expect(coverage.codesWithoutAScript).toEqual([])
    expect(coverage.orphanScripts).toEqual([])
  })

  it('keys every script by a code name and carries a version', () => {
    for (const script of SUPPORT_SCRIPTS) {
      expect(SUPPORT_ERROR_CODES).toContain(script.code)
      expect(script.version).toBe(SUPPORT_SCRIPT_VERSION)
      expect(script.textKey.startsWith('support.script.')).toBe(true)
      expect(script.checklist.length).toBeGreaterThan(0)
    }
  })

  it('finds a script by code and returns null for an unknown one', () => {
    expect(scriptFor('wrong_key')?.code).toBe('wrong_key')
    expect(scriptFor('nonsense')).toBeNull()
  })
})
