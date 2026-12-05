/** The stop and return panel reads in both locales and names the rule behind a refusal. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LANE_EN } from '@learning-hub/core/i18n/catalogs/lanes'
import { LANE_AR } from '@learning-hub/core/i18n/catalogs/lanes/ar'
import {
  LIFECYCLE_ERROR_KEYS,
  LIFECYCLE_KEYS,
  TutorLifecycle,
  lifecycleErrorKey,
} from '../src/components/TutorLifecyclePanel'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { copy } from './support/copy'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

const panel = (over: Partial<React.ComponentProps<typeof TutorLifecycle>> = {}) =>
  React.createElement(TutorLifecycle, {
    locale: 'en',
    paused: false,
    busy: false,
    error: null,
    blocked: [],
    handle: '',
    onHandle: () => {},
    onBlock: () => {},
    onUnblock: () => {},
    onStop: () => {},
    onResume: () => {},
    ...over,
  })

describe('TutorLifecycle', () => {
  it('has an English and Arabic line for every key it uses', () => {
    for (const key of [...LIFECYCLE_KEYS, ...Object.values(LIFECYCLE_ERROR_KEYS)]) {
      expect(LANE_EN[key], key).toBeTruthy()
      expect(LANE_AR[key], key).toBeTruthy()
    }
  })

  it('offers the stop action while the tutor is listed', () => {
    const out = html(panel())
    expect(out).toContain('Stop tutoring')
    expect(out).not.toContain(en('l9.lifecycle.stopped', { count: 0 }))
    expect(out).toContain('dir="ltr"')
  })

  it('shows the declined count and the resume action once stopped', () => {
    const out = html(panel({ paused: true, declinedCount: 3 }))
    expect(out).toContain('3 open requests were declined')
    expect(out).toContain('Return to tutoring')
    expect(out).toContain(en('l9.lifecycle.resumeHint'))
  })

  it('reads right to left in Arabic', () => {
    const out = html(panel({ locale: 'ar', paused: true, declinedCount: 2 }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('عُد إلى التدريس')
  })

  it('words a refusal by the rule the server named', () => {
    expect(lifecycleErrorKey('no_windows')).toBe('l9.lifecycle.err.noWindows')
    expect(lifecycleErrorKey('not_a_tutor')).toBe('l9.lifecycle.err.notTutor')
    expect(lifecycleErrorKey('anything_else')).toBe('l9.lifecycle.err.generic')
    expect(lifecycleErrorKey(undefined)).toBe('l9.lifecycle.err.generic')
  })

  it('renders the refusal line when there is one', () => {
    const out = html(panel({ paused: true, error: 'l9.lifecycle.err.noWindows' }))
    expect(out).toContain(copy('l9.lifecycle.err.noWindows'))
  })
})

describe('blocked learners', () => {
  it('says nobody is blocked when the list is empty', () => {
    expect(html(panel())).toContain('Nobody is blocked')
  })

  it('lists a blocked handle with the action to lift it', () => {
    const out = html(panel({ blocked: ['bob'] }))
    expect(out).toContain('bob')
    expect(out).toContain('Lift')
    expect(out).toContain(en('l9.lifecycle.blockHint'))
  })
})
