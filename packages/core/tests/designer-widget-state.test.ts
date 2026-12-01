/**
 * The widget state model (spec 06.06 DSG-503): eight states, explicit transitions, one action per
 * state, and an announcement only when the state actually changed.
 */
import { describe, expect, it } from 'vitest'
import {
  announceState,
  keepsPreviousRender,
  nextWidgetState,
  skeletonHeight,
  stateAction,
  STATE_COPY_KEY,
  WIDGET_STATES,
  type WidgetState,
} from '../src/designer/widget-state'

describe('transitions (DSG-503 rules 1 to 5)', () => {
  it('goes from loading to each of the terminal states it can learn', () => {
    expect(nextWidgetState('loading', 'loaded')).toBe('ready')
    expect(nextWidgetState('loading', 'loaded_empty')).toBe('empty')
    expect(nextWidgetState('loading', 'denied')).toBe('denied')
    expect(nextWidgetState('loading', 'failed')).toBe('error')
    expect(nextWidgetState('loading', 'went_offline')).toBe('offline')
    expect(nextWidgetState('loading', 'unsupported')).toBe('unsupported')
  })

  it('keeps the last good render visible while refreshing, marked stale', () => {
    expect(nextWidgetState('ready', 'load')).toBe('loading')
    expect(nextWidgetState('ready', 'went_stale')).toBe('stale')
    expect(nextWidgetState('stale', 'loaded')).toBe('ready')
    expect(nextWidgetState('stale', 'went_offline')).toBe('offline')
  })

  it('recovers from error only through a retry or a new load', () => {
    expect(nextWidgetState('error', 'retry')).toBe('loading')
    expect(nextWidgetState('error', 'went_stale')).toBe('error')
  })

  it('never leaves the unsupported state: an unknown widget stays unsupported', () => {
    for (const event of ['load', 'loaded', 'loaded_empty', 'denied', 'failed'] as const) {
      expect(nextWidgetState('unsupported', event)).toBe('unsupported')
    }
  })

  it('leaves a widget where it is for an event that does not apply', () => {
    expect(nextWidgetState('ready', 'loaded_empty')).toBe('ready')
    expect(nextWidgetState('offline', 'went_stale')).toBe('offline')
  })

  it('has a copy key for every state', () => {
    for (const state of WIDGET_STATES) expect(STATE_COPY_KEY[state]).toMatch(/^designer\.state\./)
  })
})

describe('the previous render (DSG-503 rule 6)', () => {
  it('survives every transition except denied and error', () => {
    expect(keepsPreviousRender('loading')).toBe(true)
    expect(keepsPreviousRender('stale')).toBe(true)
    expect(keepsPreviousRender('offline')).toBe(true)
    expect(keepsPreviousRender('denied')).toBe(false)
    expect(keepsPreviousRender('error')).toBe(false)
  })
})

describe('the skeleton (DSG-503 rule 1)', () => {
  it('reserves the final height so nothing jumps when data lands', () => {
    expect(skeletonHeight(184)).toBe(184)
    expect(skeletonHeight(183.6)).toBe(184)
    expect(skeletonHeight(-4)).toBe(0)
  })
})

describe('one action per state (DSG-503 rule 2)', () => {
  const expected: Record<WidgetState, ReturnType<typeof stateAction>> = {
    loading: 'none',
    ready: 'none',
    empty: 'add_data',
    denied: 'choose_source',
    offline: 'refresh',
    stale: 'refresh',
    error: 'retry',
    unsupported: 'none',
  }

  it('maps every state to the action that moves it forward', () => {
    for (const state of WIDGET_STATES) expect(stateAction(state)).toBe(expected[state])
  })
})

describe('announcements (DSG-503 rule 7)', () => {
  it('announces a change once when the widget opted in', () => {
    expect(announceState('loading', 'ready', true)).toBe(STATE_COPY_KEY.ready)
  })

  it('stays quiet without opt-in and when nothing changed', () => {
    expect(announceState('loading', 'ready', false)).toBeNull()
    expect(announceState('ready', 'ready', true)).toBeNull()
  })
})
