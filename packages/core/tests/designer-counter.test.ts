import { describe, expect, it } from 'vitest'
import {
  COUNTER_DEFAULT_TOP,
  counterTop,
  counterView,
  parseCounter,
  resetCounter,
  stepDown,
  stepUp,
} from '../src/blocks/counter'

const fresh = () => parseCounter({ value: 0, label: '' })

describe('a counter block (DSG-13900)', () => {
  it('starts at zero, never at one', () => {
    const state = fresh()
    expect(state.value).toBe(0)
    expect(counterView(state, 'en').text).toBe('0')
  })

  it('keeps the number and the person own label', () => {
    const state = parseCounter({ value: 3, label: 'Pages read' })
    expect(state.value).toBe(3)
    expect(counterView(state, 'en').label).toBe('Pages read')
  })

  it('shows no label the person did not type', () => {
    expect(counterView(fresh(), 'en').label).toBeNull()
    expect(counterView(parseCounter({ value: 2, label: '   ' }), 'en').label).toBeNull()
  })

  it('shows no line about a counter at zero', () => {
    expect(counterView(fresh(), 'en').notice).toBeNull()
  })

  it('gives each block its own number', () => {
    const first = stepUp(fresh())
    const second = fresh()
    expect(first.value).toBe(1)
    expect(second.value).toBe(0)
  })

  it('draws the number in the page digits', () => {
    const state = parseCounter({ value: 12, label: '' })
    expect(counterView(state, 'en').text).toBe('12')
    expect(counterView(state, 'ar', 'arab').text).toBe('١٢')
    expect(counterView(state, 'en', 'arab').text).toBe('١٢')
  })
})

describe('the counter stepped up (DSG-13901)', () => {
  it('adds one for one press', () => {
    let state = fresh()
    state = stepUp(state)
    expect(state.value).toBe(1)
    state = stepUp(state)
    expect(state.value).toBe(2)
  })

  it('stops at the top and says nothing about it', () => {
    let state = parseCounter({ value: COUNTER_DEFAULT_TOP - 1, label: '' })
    state = stepUp(state)
    expect(state.value).toBe(COUNTER_DEFAULT_TOP)
    expect(counterView(state, 'en').atTop).toBe(true)
    const pressed = stepUp(state)
    expect(pressed.value).toBe(COUNTER_DEFAULT_TOP)
    expect(counterView(pressed, 'en').notice).toBeNull()
  })

  it('never rolls over to zero at the top', () => {
    const state = stepUp(parseCounter({ value: COUNTER_DEFAULT_TOP, label: '' }))
    expect(state.value).toBe(COUNTER_DEFAULT_TOP)
  })
})

describe('the counter stepped back (DSG-13902)', () => {
  it('takes one back for one press', () => {
    expect(stepDown(parseCounter({ value: 2, label: '' })).value).toBe(1)
  })

  it('stops at zero without a minus sign', () => {
    const atZero = stepDown(parseCounter({ value: 0, label: '' }))
    expect(atZero.value).toBe(0)
    expect(counterView(atZero, 'en').text).toBe('0')
    expect(counterView(atZero, 'en').text).not.toContain('-')
    expect(counterView(atZero, 'en').canReset).toBe(false)
  })

  it('resets only when the person asks, and offers the control first', () => {
    const counted = parseCounter({ value: 4, label: 'Cups' })
    expect(counterView(counted, 'en').canReset).toBe(true)
    expect(resetCounter(counted).value).toBe(0)
    expect(resetCounter(counted).label).toBe('Cups')
  })

  it('never resets itself on a reopen', () => {
    const stored = parseCounter({ value: 5, label: '' })
    expect(parseCounter({ value: stored.value, label: stored.label }).value).toBe(5)
  })
})

describe('a counter at the top of its range (DSG-13903)', () => {
  it('holds the app top of 999 until the person sets one', () => {
    expect(COUNTER_DEFAULT_TOP).toBe(999)
    expect(counterTop({ top: null })).toBe(COUNTER_DEFAULT_TOP)
    expect(counterTop({ top: 1200 })).toBe(1200)
  })

  it('draws a number past the top at the top rather than refusing the page', () => {
    expect(parseCounter({ value: 4000, label: '' }).value).toBe(COUNTER_DEFAULT_TOP)
    expect(parseCounter({ value: 1200, label: '', top: 1100 }).value).toBe(1100)
  })

  it('keeps every digit of a four figure number', () => {
    const state = parseCounter({ value: 1200, label: '', top: 1500 })
    expect(counterView(state, 'en').text).toBe('1,200')
    expect(counterView(state, 'en').clamp).toBeNull()
  })
})

describe('what a counter never does (DSG-13904)', () => {
  it('keeps no history of steps', () => {
    const state = stepUp(stepUp(fresh()))
    expect(counterView(state, 'en').history).toBeNull()
  })
})
