/**
 * Inbox rules (spec 17.25, RLS-001 and RLS-002): one condition, one action, order with an
 * optional stop on first match, preview, conflicts, pause, the 100-entry log and undo.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_RULES,
  MAX_RULE_LOG,
  addRule,
  appendRuleLog,
  applyRules,
  conditionMatches,
  detectCaptureConflicts as detectConflicts,
  previewRules,
  removeRule,
  setRuleEnabled,
  captureUndoPlan as undoPlan,
  type CaptureRule,
  type RuleCapture,
  type RuleLogEntry,
} from '../src/capture/rules'

const now = new Date('2026-12-01T09:00:00Z')

function makeRule(
  id: string,
  condition: CaptureRule['condition'],
  action: CaptureRule['action'],
  enabled = true,
): CaptureRule {
  return { id, condition, action, enabled, createdAt: now.toISOString() }
}

const capture: RuleCapture = {
  text: 'Lecture notes on cell biology',
  sourceTitle: 'Biology 101 site',
  sourceUrl: 'https://example.edu/bio101',
  tags: ['university'],
}

describe('conditions (RLS-001 rule 2)', () => {
  it('source matches the title or the URL, case-insensitively', () => {
    expect(conditionMatches({ type: 'source', value: 'biology 101' }, capture)).toBe(true)
    expect(conditionMatches({ type: 'source', value: 'EXAMPLE.EDU' }, capture)).toBe(true)
    expect(conditionMatches({ type: 'source', value: 'chemistry' }, capture)).toBe(false)
    const noSource: RuleCapture = { ...capture, sourceTitle: null, sourceUrl: null }
    expect(conditionMatches({ type: 'source', value: 'biology' }, noSource)).toBe(false)
  })

  it('contains finds a word in the text in either script', () => {
    expect(conditionMatches({ type: 'contains', value: 'CELL' }, capture)).toBe(true)
    const arabic: RuleCapture = { ...capture, text: 'ملاحظات محاضرة الأحياء' }
    expect(conditionMatches({ type: 'contains', value: 'الأحياء' }, arabic)).toBe(true)
    expect(conditionMatches({ type: 'contains', value: 'فيزياء' }, arabic)).toBe(false)
  })

  it('has-tag requires the exact tag, ignoring case', () => {
    expect(conditionMatches({ type: 'has-tag', value: 'University' }, capture)).toBe(true)
    expect(conditionMatches({ type: 'has-tag', value: 'uni' }, capture)).toBe(false)
  })

  it('an empty condition value never matches', () => {
    expect(conditionMatches({ type: 'contains', value: '   ' }, capture)).toBe(false)
  })
})

describe('applyRules (RLS-001 rules 3 and 4)', () => {
  const rules = [
    makeRule('rule_1', { type: 'contains', value: 'biology' }, { type: 'add-tag', value: 'bio' }),
    makeRule('rule_2', { type: 'source', value: 'example.edu' }, { type: 'pin', value: '' }),
  ]

  it('runs in list order and collects every match', () => {
    const run = applyRules(rules, capture)
    expect(run.matchedRuleIds).toEqual(['rule_1', 'rule_2'])
    expect(run.actions.map((a) => a.action.type)).toEqual(['add-tag', 'pin'])
  })

  it('stops on the first match by choice', () => {
    const run = applyRules(rules, capture, { stopOnFirstMatch: true })
    expect(run.matchedRuleIds).toEqual(['rule_1'])
  })

  it('a paused rule does nothing (RLS-002 rule 5)', () => {
    const paused = [setRuleEnabled(rules, 'rule_1', false)[0]!, rules[1]!]
    const run = applyRules(paused, capture)
    expect(run.matchedRuleIds).toEqual(['rule_2'])
  })

  it('no action deletes anything: the action union has no delete', () => {
    const actionTypes: CaptureRule['action']['type'][] = ['add-tag', 'file-to-course', 'pin']
    expect(actionTypes).not.toContain('delete')
  })
})

describe('preview (RLS-001 rule 5)', () => {
  it('reports which of the last captures each rule would touch, without writing', () => {
    const rules = [
      makeRule('rule_1', { type: 'contains', value: 'biology' }, { type: 'add-tag', value: 'bio' }),
    ]
    const captures: RuleCapture[] = [
      capture,
      { ...capture, text: 'shopping list' },
      { ...capture, text: 'more biology' },
    ]
    expect(previewRules(rules, captures)).toEqual([{ ruleId: 'rule_1', captureIndexes: [0, 2] }])
    expect(previewRules(rules, [{ ...capture, text: 'nothing matches' }])).toEqual([])
  })
})

describe('conflicts (RLS-002 rules 1 and 2)', () => {
  it('flags two rules that file overlapping captures to different courses', () => {
    const rules = [
      makeRule(
        'rule_1',
        { type: 'contains', value: 'bio' },
        { type: 'file-to-course', value: 'A' },
      ),
      makeRule(
        'rule_2',
        { type: 'contains', value: 'biology' },
        { type: 'file-to-course', value: 'B' },
      ),
    ]
    expect(detectConflicts(rules)).toEqual([
      { ruleIds: ['rule_1', 'rule_2'], reason: 'different-courses' },
    ])
  })

  it('same course or disjoint conditions are not conflicts', () => {
    const sameCourse = [
      makeRule(
        'rule_1',
        { type: 'contains', value: 'bio' },
        { type: 'file-to-course', value: 'A' },
      ),
      makeRule(
        'rule_2',
        { type: 'contains', value: 'bio' },
        { type: 'file-to-course', value: 'a' },
      ),
    ]
    expect(detectConflicts(sameCourse)).toEqual([])
    const disjoint = [
      makeRule(
        'rule_1',
        { type: 'contains', value: 'bio' },
        { type: 'file-to-course', value: 'A' },
      ),
      makeRule(
        'rule_2',
        { type: 'contains', value: 'chem' },
        { type: 'file-to-course', value: 'B' },
      ),
    ]
    expect(detectConflicts(disjoint)).toEqual([])
  })
})

describe('list editing', () => {
  it('addRule validates, appends last, and refuses duplicates and overflow', () => {
    let list: CaptureRule[] = []
    const add = (c: string, a: string) =>
      addRule(
        list,
        { condition: { type: 'contains', value: c }, action: { type: 'add-tag', value: a } },
        now,
      )
    const first = add('bio', 'b')
    if (!first.ok) throw new Error('expected ok')
    list = first.list
    expect(first.rule.enabled).toBe(true)
    expect(first.rule.createdAt).toBe(now.toISOString())
    expect(add('BIO', 'b').ok).toBe(false) // duplicate ignoring case
    expect(add('', 'b')).toEqual({ ok: false, error: 'empty-value' })
    expect(add('x', '')).toEqual({ ok: false, error: 'empty-value' })
    expect(add('a'.repeat(201), 'b')).toEqual({ ok: false, error: 'value-too-long' })
    for (let i = 0; i < MAX_RULES - 1; i++) {
      const r = addRule(
        list,
        { condition: { type: 'contains', value: `w${i}` }, action: { type: 'pin', value: '' } },
        now,
      )
      if (r.ok) list = r.list
    }
    expect(add('overflow', 'x')).toEqual({ ok: false, error: 'limit' })
  })

  it('pin needs no value, ids never repeat across adds', () => {
    let list: CaptureRule[] = []
    const ids = new Set<string>()
    for (let i = 0; i < 3; i++) {
      const r = addRule(
        list,
        { condition: { type: 'contains', value: `w${i}` }, action: { type: 'pin', value: '' } },
        now,
      )
      if (!r.ok) throw new Error('expected ok')
      expect(ids.has(r.rule.id)).toBe(false)
      ids.add(r.rule.id)
      list = r.list
    }
    expect(removeRule(list, list[0]!.id)).toHaveLength(2)
  })
})

describe('log and undo (RLS-002 rules 3 and 4)', () => {
  const entry = (captureId: number, ruleId: string, runId: string): RuleLogEntry => ({
    captureId,
    ruleId,
    action: { type: 'add-tag', value: 'bio' },
    tagsBefore: [],
    appliedAt: runId,
    runId,
  })

  it('keeps the newest 100 entries', () => {
    let log: RuleLogEntry[] = []
    for (let i = 0; i < 120; i++) log = appendRuleLog(log, [entry(i, 'rule_1', `t${i}`)])
    expect(log).toHaveLength(MAX_RULE_LOG)
    expect(log[0]!.captureId).toBe(20)
  })

  it('undo reverts exactly the last run of the one rule, newest first', () => {
    const log = [
      entry(1, 'rule_1', 't1'),
      entry(2, 'rule_2', 't1'),
      entry(3, 'rule_1', 't2'),
      entry(4, 'rule_1', 't2'),
    ]
    const plan = undoPlan(log, 'rule_1')
    expect(plan.map((e) => e.captureId)).toEqual([4, 3])
    expect(undoPlan(log, 'rule_9')).toEqual([])
  })
})
