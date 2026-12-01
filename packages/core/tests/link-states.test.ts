import { describe, expect, it } from 'vitest'
import {
  TARGET_STATES,
  isTargetState,
  stateAfterTargetAppears,
  targetStateLabelKeys,
  targetView,
  type TargetViewInput,
} from '../src/knowledge/link-states'

const input = (over: Partial<TargetViewInput> = {}): TargetViewInput => ({
  state: 'ok',
  requestedText: 'Quarterly plan',
  title: 'Quarterly plan',
  privateLabel: 'Private note',
  ...over,
})

describe('link target states', () => {
  it('keeps the state list closed', () => {
    expect([...TARGET_STATES]).toEqual(['ok', 'missing', 'private'])
    expect(isTargetState('missing')).toBe(true)
    expect(isTargetState('deleted')).toBe(false)
  })

  it('reads a present target normally and allows card mode', () => {
    const view = targetView(input())
    expect(view.text).toBe('Quarterly plan')
    expect(view.broken).toBe(false)
    expect(view.locked).toBe(false)
    expect(view.cardAllowed).toBe(true)
    expect(view.offersFix).toBe(false)
    expect(view.screenReaderKey).toBe(null)
  })

  it('shows a missing target broken, with the text the writer typed', () => {
    const view = targetView(input({ state: 'missing' }))
    expect(view.text).toBe('Quarterly plan')
    expect(view.broken).toBe(true)
    expect(view.cardAllowed).toBe(false)
    expect(view.offersFix).toBe(true)
    expect(view.screenReaderKey).toBe('link.state.missing')
  })

  it('shows a private target as Private note with a lock and no real title', () => {
    const view = targetView(input({ state: 'private', title: 'Salary review' }))
    expect(view.text).toBe('Private note')
    expect(view.locked).toBe(true)
    expect(view.broken).toBe(false)
    expect(view.text).not.toContain('Salary')
    expect(view.screenReaderKey).toBe('link.state.private')
  })

  it('never offers a fix action for a private target', () => {
    expect(targetView(input({ state: 'private' })).offersFix).toBe(false)
  })

  it('degrades card mode to inline for both broken states', () => {
    expect(targetView(input({ state: 'missing' })).cardAllowed).toBe(false)
    expect(targetView(input({ state: 'private' })).cardAllowed).toBe(false)
  })

  it('clears the broken state when the target appears', () => {
    const broken = targetView(input({ state: 'missing' }))
    const fixed = stateAfterTargetAppears(broken, input())
    expect(fixed.state).toBe('ok')
    expect(fixed.broken).toBe(false)
    expect(fixed.offersFix).toBe(false)
  })

  it('leaves a private target private even when it resolves', () => {
    const view = targetView(input({ state: 'private' }))
    expect(stateAfterTargetAppears(view, input())).toBe(view)
  })

  it('names the label keys a screen reader needs', () => {
    expect(targetStateLabelKeys()).toEqual([
      'link.state.missing',
      'link.state.private',
      'link.state.fix',
    ])
  })
})
