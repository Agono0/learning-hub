/**
 * A whole-block text edit keeps the runs it did not touch (spec 02, BLK-020): the editor hands back
 * plain text, so bold, links and inline objects have to survive the round trip.
 */
import { describe, expect, it } from 'vitest'
import { editRuns, normalizeRuns, toPlainText, type Run } from '@learning-hub/core/blocks/index'

const bold = (t: string): Run => ({ t, m: { b: true } })
const link = (title: string): Run => ({ t: '\ufffc', ref: { kind: 'page', title } })

describe('editRuns', () => {
  it('returns the same runs when the text did not change', () => {
    const runs = [bold('Bold'), { t: ' plain' }]
    expect(editRuns(runs, 'Bold plain')).toEqual(normalizeRuns(runs))
  })

  it('keeps the bold run when text is appended after it', () => {
    const runs = [bold('Bold'), { t: ' plain' }]
    const next = editRuns(runs, 'Bold plain more')
    expect(toPlainText(next)).toBe('Bold plain more')
    expect(next[0]).toEqual(bold('Bold'))
    // The typed text joins the plain run after the bold one, which stays bold.
    expect(next.at(-1)?.t).toBe(' plain more')
    expect(next.at(-1)?.m).toBeUndefined()
  })

  it('keeps a link run when the edit sits beside it', () => {
    const runs = [{ t: 'see ' }, link('Roadmap'), { t: ' today' }]
    const next = editRuns(runs, 'see Roadmap today!')
    expect(toPlainText(next)).toBe('see Roadmap today!')
    expect(next.filter((r) => r.ref)).toHaveLength(1)
    expect(next.at(-1)?.t).toBe(' today!')
  })

  it('drops the link run when the edit covers it', () => {
    const runs = [{ t: 'see ' }, link('Roadmap'), { t: ' today' }]
    const next = editRuns(runs, 'see the plan today')
    expect(toPlainText(next)).toBe('see the plan today')
    expect(next.some((r) => r.ref)).toBe(false)
  })

  it('types into a bold word with its marks', () => {
    const runs = [bold('Bold'), { t: ' plain' }]
    const next = editRuns(runs, 'Bolder plain')
    expect(next[0].m).toEqual({ b: true })
    expect(toPlainText(next)).toBe('Bolder plain')
  })

  it('deletes inside a run without disturbing the rest', () => {
    const runs = [{ t: 'one ' }, bold('two'), { t: ' three' }]
    const next = editRuns(runs, 'one three')
    expect(toPlainText(next)).toBe('one three')
    // Only the characters the edit did not touch keep their mark: the 't' the two words share.
    expect(next.filter((r) => r.m?.b).map((r) => r.t)).toEqual(['t'])
  })
})
