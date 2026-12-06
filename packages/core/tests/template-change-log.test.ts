import { describe, expect, it } from 'vitest'
import type { Change, ReleaseDiff } from '../src/template-package/diff'
import {
  CHANGE_NOTE_MAX,
  CHANGE_NOTE_MIN,
  changeLogPayload,
  contradictionWarnings,
  localizedNote,
  summarizeDiff,
  validateChangeLog,
} from '../src/template-package/change-log'

const diffOf = (changes: Change[]): ReleaseDiff => ({
  changes,
  total: changes.length,
  truncated: false,
})

const change = (kind: Change['kind'], id: string, extra: Partial<Change> = {}): Change => ({
  kind,
  id,
  touchesLearnerState: false,
  ...extra,
})

describe('validateChangeLog (VTB-520 rule 1)', () => {
  it('accepts a note inside the bounds with one tagged entry', () => {
    const check = validateChangeLog({
      note: 'Fixes the answer key on question four.',
      changes: [{ tag: 'fix', text: 'Answer key for question four' }],
    })
    expect(check).toEqual({ ok: true, problems: [] })
  })

  it('refuses a note shorter than ten characters', () => {
    const check = validateChangeLog({ note: 'fixed', changes: [{ tag: 'fix', text: 'x' }] })
    expect(check.ok).toBe(false)
    expect(check.problems.map((p) => p.code)).toContain('note-too-short')
    expect(CHANGE_NOTE_MIN).toBe(10)
  })

  it('refuses a note past the ceiling and keeps the number in the message', () => {
    const check = validateChangeLog({
      note: 'x'.repeat(CHANGE_NOTE_MAX + 1),
      changes: [{ tag: 'added', text: 'a page' }],
    })
    expect(check.problems[0]?.code).toBe('note-too-long')
    expect(check.problems[0]?.message).toContain(String(CHANGE_NOTE_MAX))
  })

  it('refuses a release with no entries at all', () => {
    const check = validateChangeLog({ note: 'Nothing much changed here.', changes: [] })
    expect(check.problems.map((p) => p.code)).toEqual(['no-entries'])
  })

  it('refuses an unknown tag and an empty entry, naming the entry by position', () => {
    const check = validateChangeLog({
      note: 'A perfectly ordinary note.',
      changes: [
        { tag: 'fix', text: 'fine' },
        { tag: 'tweak', text: 'not a tag' },
        { tag: 'added', text: '   ' },
      ],
    })
    expect(check.problems.map((p) => p.code)).toEqual(['bad-tag', 'empty-entry'])
    expect(check.problems[0]?.message).toContain('Entry 2')
    expect(check.problems[1]?.message).toContain('Entry 3')
  })

  it('treats a missing note and missing entries the same as empty ones', () => {
    const check = validateChangeLog({})
    expect(check.ok).toBe(false)
    expect(check.problems.map((p) => p.code)).toEqual(['note-too-short', 'no-entries'])
  })
})

describe('summarizeDiff (VTB-520 rule 2)', () => {
  it('counts pages, nodes, strings, tokens and assets, and flags learner state', () => {
    const summary = summarizeDiff(
      diffOf([
        change('page-added', 'p2'),
        change('page-removed', 'p1'),
        change('node-added', 'n1'),
        change('node-removed', 'n2'),
        change('node-moved', 'n3'),
        change('style', 'n4', { structural: true }),
        change('style', 'n5'),
        change('string', 's1'),
        change('token', 't1'),
        change('asset', 'a1'),
        change('prop', 'n6', { touchesLearnerState: true }),
      ]),
    )
    expect(summary.pages).toEqual({ added: 1, removed: 1, changed: 0 })
    expect(summary.nodes).toEqual({ added: 1, removed: 1, moved: 1, restyled: 1 })
    expect(summary.strings).toBe(1)
    expect(summary.tokens).toBe(1)
    expect(summary.assets).toBe(1)
    expect(summary.total).toBe(11)
    expect(summary.touchesLearnerData).toBe(true)
    expect(summary.truncated).toBe(false)
  })

  it('reports an empty diff as empty rather than as a patch', () => {
    const summary = summarizeDiff(diffOf([]))
    expect(summary.total).toBe(0)
    expect(summary.touchesLearnerData).toBe(false)
    expect(summary.nodes).toEqual({ added: 0, removed: 0, moved: 0, restyled: 0 })
  })

  it('carries the truncation flag through, so counts read as a floor', () => {
    const summary = summarizeDiff({
      changes: [change('string', 's1')],
      total: 2500,
      truncated: true,
    })
    expect(summary.truncated).toBe(true)
    expect(summary.total).toBe(2500)
    expect(summary.strings).toBe(1)
  })
})

describe('contradictionWarnings (VTB-520 rule 2)', () => {
  const layoutChanged = summarizeDiff(diffOf([change('node-moved', 'n1')]))

  it('flags a note that says the layout did not change when nodes moved', () => {
    const warnings = contradictionWarnings('Bug fixes only, no layout changes.', layoutChanged)
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('layout')
  })

  it('says nothing when the note matches the diff', () => {
    const warnings = contradictionWarnings('Fixes the answer key.', layoutChanged)
    expect(warnings).toEqual([])
  })

  it('flags an Arabic claim the same way, because notes ship in the creator language', () => {
    const warnings = contradictionWarnings('إصلاحات فقط، بدون تغييرات في التصميم.', layoutChanged)
    expect(warnings).toHaveLength(1)
  })

  it('flags a promise that answers are untouched when a change touches learner state', () => {
    const summary = summarizeDiff(diffOf([change('prop', 'n1', { touchesLearnerState: true })]))
    const warnings = contradictionWarnings('Your answers are untouched.', summary)
    expect(warnings[0]).toContain('learner')
  })

  it('does not flag a note that mentions several things when only one claim is false', () => {
    const summary = summarizeDiff(diffOf([change('page-added', 'p2'), change('string', 's1')]))
    const warnings = contradictionWarnings('No new pages, and the text reads better.', summary)
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('pages')
  })
})

describe('changeLogPayload and localizedNote (VTB-520 rules 8 and 9)', () => {
  const log = {
    note: 'Fixes the answer key on question four.',
    changes: [{ tag: 'fix' as const, text: '  Answer key for question four  ' }],
  }

  it('attaches the generated summary and trims the creator text', () => {
    const payload = changeLogPayload(log, diffOf([change('string', 's1')]))
    expect(payload.note).toBe('Fixes the answer key on question four.')
    expect(payload.changes[0]?.text).toBe('Answer key for question four')
    expect(payload.summary?.strings).toBe(1)
  })

  it('refuses to build a payload from a log that fails the rules', () => {
    expect(() => changeLogPayload({ note: 'short', changes: [] }, diffOf([]))).toThrow()
  })

  it('falls back to the default note when a translation is missing or empty', () => {
    expect(localizedNote(log, 'ar', {})).toBe(log.note)
    expect(localizedNote(log, 'ar', { ar: '   ' })).toBe(log.note)
    expect(localizedNote(log, 'ar', { ar: 'إصلاح مفتاح الإجابة' })).toBe('إصلاح مفتاح الإجابة')
  })
})
