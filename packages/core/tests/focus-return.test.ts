import { describe, expect, it } from 'vitest'
import {
  EMPTY_FOCUS_STACK,
  canReturnFocus,
  clearFocus,
  focusHistory,
  popFocus,
  pushFocus,
} from '../src/keyfirst/focus-return'

describe('focus return and history', () => {
  it('returns focus to where it came from', () => {
    const stack = pushFocus(EMPTY_FOCUS_STACK, { id: 'card-7', labelKey: 'card' })
    const result = popFocus(stack)
    expect(result.focusId).toBe('card-7')
    expect(result.stack.entries).toEqual([])
    expect(result.fallbackKey).toBeUndefined()
  })

  it('lands on the page start when the stack is empty, and says so', () => {
    const result = popFocus(EMPTY_FOCUS_STACK)
    expect(result.focusId).toBe('main')
    expect(result.fallbackKey).toBe('klm.focus.fallback')
  })

  it('walks back through several panels in reverse order', () => {
    let stack = pushFocus(EMPTY_FOCUS_STACK, { id: 'a', labelKey: 'a' })
    stack = pushFocus(stack, { id: 'b', labelKey: 'b' })
    expect(focusHistory(stack)).toEqual(['a', 'b'])
    const first = popFocus(stack)
    expect(first.focusId).toBe('b')
    expect(popFocus(first.stack).focusId).toBe('a')
  })

  it('clears everything on a route change', () => {
    const result = clearFocus()
    expect(result.stack.entries).toEqual([])
    expect(result.focusId).toBe('main')
    expect(result.fallbackKey).toBe('klm.focus.fallback')
  })

  it('knows when a real return is possible', () => {
    expect(canReturnFocus(EMPTY_FOCUS_STACK)).toBe(false)
    expect(canReturnFocus(pushFocus(EMPTY_FOCUS_STACK, { id: 'x', labelKey: 'x' }))).toBe(true)
  })
})
