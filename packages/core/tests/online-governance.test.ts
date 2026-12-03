/** The governance checklist before a rollout (MKT-506). */
import { describe, expect, it } from 'vitest'
import {
  CHECKLIST_ITEMS,
  VERIFIED_ITEMS,
  checklist,
  complete,
  disableSharedDesigns,
  rerun,
  type Answers,
} from '../src/online/governance'

const facts = { defaultDesignExists: true, policyExists: true, auditEnabled: true }
const answers: Answers = {
  memberThemeDecided: true,
  contrastMinimumChosen: true,
  exitPlanStated: true,
}

describe('the checklist', () => {
  it('lists six items, three of which the app verifies', () => {
    expect(CHECKLIST_ITEMS).toHaveLength(6)
    expect(VERIFIED_ITEMS).toEqual(['default_design', 'policy_set', 'audit_enabled'])
  })

  it('is complete only when every row is satisfied', () => {
    const result = checklist(facts, answers)
    expect(result.complete).toBe(true)
    expect(result.remaining).toEqual([])
  })

  it('blocks the rollout and names what is left', () => {
    const result = checklist(
      { defaultDesignExists: true, policyExists: false, auditEnabled: true },
      { ...answers, exitPlanStated: false },
    )
    expect(result.complete).toBe(false)
    expect(result.remaining).toEqual(['policy_set', 'exit_plan'])
  })

  it('checks the verifiable rows itself rather than trusting the admin', () => {
    const result = checklist(
      { defaultDesignExists: false, policyExists: true, auditEnabled: true },
      answers,
    )
    const row = result.rows.find((entry) => entry.item === 'default_design')
    expect(row).toEqual({
      item: 'default_design',
      verified: true,
      satisfied: false,
      consequenceKey: 'workspace.governance.consequence.default_design',
    })
  })

  it('names the consequence of every item', () => {
    const result = checklist(facts, answers)
    expect(result.rows.every((row) => row.consequenceKey.startsWith('workspace.governance.'))).toBe(
      true,
    )
  })
})

describe('the record', () => {
  const result = checklist(facts, answers)

  it('is written only when the checklist is complete', () => {
    expect(complete(result, '@admin', 1_000, answers)).toEqual({
      completedBy: '@admin',
      completedAt: 1_000,
      answers,
    })
    const blocked = checklist(
      { defaultDesignExists: false, policyExists: true, auditEnabled: true },
      answers,
    )
    expect(complete(blocked, '@admin', 1_000, answers)).toBe(null)
  })

  it('keeps the earlier record when the checklist is re-run', () => {
    const first = complete(result, '@admin', 1_000, answers)
    const second = complete(result, '@admin', 2_000, answers)
    expect(rerun(rerun([], first), second)).toEqual([first, second])
  })

  it('adds nothing when the re-run is still blocked', () => {
    const first = complete(result, '@admin', 1_000, answers)
    if (!first) throw new Error('expected the checklist to complete for an admin')
    expect(rerun([first], null)).toEqual([first])
  })

  it('keeps installed items when shared designs are turned off', () => {
    expect(disableSharedDesigns()).toEqual({ installedItemsKept: true, discoveryOff: true })
  })
})
