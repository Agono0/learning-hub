/**
 * RPR-102 / RPR-103: the score request, the suggested wait and the gap handoff, tested off the page.
 * The page keeps only the state that drives them.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { handoffState, scoreBody, suggestedWaitLabel } from '../src/lib/free-recall-round'

describe('scoreBody', () => {
  it('carries the round it is given', () => {
    expect(scoreBody('A passage', 'what I remember', [])).toEqual({
      action: 'score',
      passage: { text: 'A passage' },
      recall: 'what I remember',
      history: [],
    })
  })

  it('carries the current history on every round, and two rounds carry their own', () => {
    const first = scoreBody('A passage', 'round one', [])
    const second = scoreBody('A passage', 'round two', [40])
    expect(first.history).toEqual([])
    expect(second.history).toEqual([40])
  })

  it('snapshots the history, so the append after a send cannot rewrite the body in flight', () => {
    const history = [40]
    const body = scoreBody('A passage', 'round two', history)
    history.push(80)
    expect(body.history).toEqual([40])
  })
})

describe('suggestedWaitLabel', () => {
  it('renders 90 minutes as 2 h and 45 minutes as 45 min', () => {
    expect(suggestedWaitLabel(90)).toBe('2 h')
    expect(suggestedWaitLabel(45)).toBe('45 min')
  })

  it('switches at an hour and rounds rather than truncating', () => {
    expect(suggestedWaitLabel(59)).toBe('59 min')
    expect(suggestedWaitLabel(60)).toBe('1 h')
    expect(suggestedWaitLabel(150)).toBe('3 h')
  })
})

describe('handoffState', () => {
  it('does not show with zero gaps', () => {
    expect(handoffState({ gapCount: 0, sent: false, busy: false }).visible).toBe(false)
  })

  it('names the gap count before a send and can be pressed', () => {
    const state = handoffState({ gapCount: 2, sent: false, busy: false })
    expect(state.visible).toBe(true)
    expect(state.label).toBe('Explain the 2 gap(s) (add to Elaborative Interrogation)')
    expect(state.disabled).toBe(false)
  })

  it('reads "Added to Elaborative Interrogation" and is disabled after a send', () => {
    const state = handoffState({ gapCount: 2, sent: true, busy: false })
    expect(state.label).toBe('Added to Elaborative Interrogation')
    expect(state.disabled).toBe(true)
  })

  it('is disabled while the send is in flight', () => {
    expect(handoffState({ gapCount: 2, sent: false, busy: true }).disabled).toBe(true)
  })

  it('re-enables for the next round, which resets sent', () => {
    expect(handoffState({ gapCount: 3, sent: false, busy: false }).disabled).toBe(false)
  })
})

describe('the free recall page uses the round module', () => {
  const page = readFileSync(join(__dirname, '../app/free-recall/page.tsx'), 'utf8')

  it('sends through scoreBody, labels the wait through suggestedWaitLabel and gates the handoff', () => {
    expect(page).toContain(
      "apiSend<ScoreResponse>(API, 'POST', scoreBody(passage, recall, history))",
    )
    expect(page).toContain('{suggestedWaitLabel(result.delayMinutes)}')
    expect(page).toContain('{handoff.visible ?')
    expect(page).toContain('disabled={handoff.disabled}')
    expect(page).not.toMatch(/delayMinutes\s*>=\s*60/)
  })
})
