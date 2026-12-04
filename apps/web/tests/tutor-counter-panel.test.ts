/** Helpers and server render for the tutoring counter-proposal panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { LANE_EN } from '@learning-hub/core/i18n/catalogs/lanes'
import { LANE_AR } from '@learning-hub/core/i18n/catalogs/lanes/ar'
import {
  COUNTER_ERROR_KEYS,
  CounterRow,
  counterErrorKey,
  mySide,
  openCounter,
  startFromInput,
  type CounterShown,
} from '../src/components/TutorCounterPanel'
import type { RequestView } from '../src/components/TutorRequestsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const request: RequestView = {
  id: 'r1',
  learner: 'bob',
  tutor: 'ann',
  course: 'Math',
  topic: null,
  rangeStart: 1,
  rangeEnd: 2,
  mode: 'single',
  state: 'pending',
  declineReason: null,
  createdAt: 0,
}
const counter = (side: 'tutor' | 'learner', state: CounterShown['state']): CounterShown => ({
  id: `c-${side}-${state}`,
  side,
  startsAt: 5_000_000,
  minutes: 45,
  state,
  createdAt: 1,
})

describe('counterErrorKey', () => {
  it('maps every refusal and has EN and AR lines for each', () => {
    for (const code of Object.keys(COUNTER_ERROR_KEYS)) {
      expect(counterErrorKey(code)).toBe(COUNTER_ERROR_KEYS[code])
    }
    for (const key of [...Object.values(COUNTER_ERROR_KEYS), 'l9.counter.err.generic']) {
      expect(LANE_EN[key], key).toBeTruthy()
      expect(LANE_AR[key], key).toBeTruthy()
    }
    expect(counterErrorKey('nope')).toBe('l9.counter.err.generic')
  })
})

describe('mySide and openCounter', () => {
  it('finds the caller side and nobody else', () => {
    expect(mySide(request, 'ann')).toBe('tutor')
    expect(mySide(request, 'bob')).toBe('learner')
    expect(mySide(request, 'eve')).toBeNull()
  })
  it('offers accept only for the other side suggestion', () => {
    const cs = [counter('tutor', 'superseded'), counter('learner', 'open')]
    expect(openCounter(cs, 'tutor')?.theirs).toBe(true)
    expect(openCounter(cs, 'learner')?.theirs).toBe(false)
    expect(openCounter([counter('tutor', 'ended')], 'tutor')).toBeNull()
  })
})

describe('startFromInput', () => {
  it('is NaN when empty and a time otherwise', () => {
    expect(Number.isNaN(startFromInput(''))).toBe(true)
    expect(Number.isNaN(startFromInput('2026-12-05T10:00'))).toBe(false)
  })
})

describe('CounterRow', () => {
  const props = {
    request,
    side: 'learner' as const,
    counters: [counter('tutor', 'open')],
    locale: 'en',
    busy: false,
    start: '',
    minutes: 30,
    onStart: () => undefined,
    onMinutes: () => undefined,
    onSend: () => undefined,
    onAccept: () => undefined,
  }
  it('shows accept when the other side has an open suggestion', () => {
    const out = html(React.createElement(CounterRow, { ...props, t: createTranslator('en') }))
    expect(out).toContain('Accept their time')
    expect(out).toContain('Suggest this time')
    expect(out).toContain('45 minutes')
  })
  it('hides accept for your own suggestion and renders Arabic labels', () => {
    const out = html(
      React.createElement(CounterRow, {
        ...props,
        side: 'tutor',
        locale: 'ar',
        t: createTranslator('ar'),
      }),
    )
    expect(out).not.toContain('قبول وقتهم')
    expect(out).toContain('اقترح هذا الوقت')
  })
})
