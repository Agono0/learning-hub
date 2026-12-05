import { describe, expect, it } from 'vitest'
import {
  RECOVERY_DAYS,
  cleanupPlan,
  duplicateSets,
  emptyRows,
  isClean,
  recoverableUntil,
  runCleanup,
  unanchoredRows,
  type CleanupAnnotation,
} from '../src/reading/cleanup'

function row(over: Partial<CleanupAnnotation> & { id: string }): CleanupAnnotation {
  return {
    kind: 'highlight',
    text: 'a quote',
    note: null,
    tags: [],
    range: { start: 0, end: 7 },
    anchorOk: true,
    feedsPrompts: false,
    ...over,
  }
}

const messy: CleanupAnnotation[] = [
  row({ id: 'h1' }),
  row({ id: 'h2' }),
  row({ id: 'h3', text: 'a different quote' }),
  row({ id: 'n1', kind: 'note', text: '   ', tags: [] }),
  row({ id: 'n2', kind: 'note', text: '   ', tags: ['keep'] }),
  row({ id: 'u1', anchorOk: false, text: 'lost words' }),
  row({ id: 'p1', feedsPrompts: true }),
  row({ id: 'p2', feedsPrompts: true }),
]

describe('cleanup of stale annotations (ARV-007)', () => {
  it('finds the three groups', () => {
    // The raw sets include the prompt-feeding rows; the plan is what leaves them alone.
    expect(duplicateSets(messy).map((s) => ({ keep: s.keep, remove: s.remove }))).toEqual([
      { keep: 'h1', remove: ['h2', 'p1', 'p2'] },
    ])
    expect(emptyRows(messy)).toEqual(['n1'])
    expect(unanchoredRows(messy)).toEqual(['u1'])
    const plan = cleanupPlan(messy)
    expect(plan.map((g) => [g.kind, g.count])).toEqual([
      ['duplicate', 1],
      ['empty', 1],
      ['unanchored', 1],
    ])
  })

  it('a highlight that feeds review prompts is never in the delete list', () => {
    const ids = cleanupPlan(messy).flatMap((g) => g.ids)
    expect(ids).not.toContain('p1')
    expect(ids).not.toContain('p2')
  })

  it('duplicates compare Arabic text after the shared fold', () => {
    const arabic = [
      row({ id: 'a1', text: '\u0623\u0637\u0631\u0648\u062d\u0629' }),
      row({ id: 'a2', text: '\u0627\u0637\u0631\u0648\u062d\u0629 ' }),
    ]
    expect(duplicateSets(arabic)).toHaveLength(1)
  })

  it('nothing is deleted without the confirmation that showed the counts', () => {
    const plan = cleanupPlan(messy)
    expect(runCleanup(plan, { confirmed: false })).toEqual({ ok: false, reason: 'unconfirmed' })
    const run = runCleanup(plan, { confirmed: true })
    expect(run.ok).toBe(true)
    if (!run.ok) return
    expect(run.deleted.sort()).toEqual(['h2', 'n1', 'u1'])
  })

  it('a clean document shows nothing', () => {
    expect(isClean(cleanupPlan([row({ id: 'only' })]))).toBe(true)
    expect(isClean(cleanupPlan(messy))).toBe(false)
  })

  it('a deletion is recoverable for thirty days', () => {
    expect(RECOVERY_DAYS).toBe(30)
    expect(recoverableUntil('2026-12-01T00:00:00.000Z')).toBe('2026-12-31T00:00:00.000Z')
    expect(recoverableUntil('not a date')).toBe('not a date')
  })
})
