/**
 * A count in a plural block, from the component that paints it.
 *
 * #4273 pluralised 47 Arabic lane files. Eleven call sites still handed the block a formatted
 * string, and `packages/core/src/i18n/plural.ts` throws on anything but a finite number, so those
 * pages died in Arabic while English read fine. This renders the two outline sentences through
 * `OutlineProgressView` with a number and reads what a reader gets. English is the control: the
 * same sentences must read exactly as they did.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'

const state = vi.hoisted(() => ({ locale: 'ar' }))

vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (id: string) => (id === 'language.locale' ? state.locale : 'latn'),
  writeStoredSetting: () => undefined,
  SETTINGS_CHANGED_EVENT: 'settings-changed',
  subscribe: () => () => undefined,
}))

import { OutlineProgressView } from '../../src/components/OutlineProgressView'

const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f\u061c]/g, '')

const progress = {
  completed: 1,
  inProgress: 0,
  lessons: 4,
  percent: 25,
  remainingMinutes: 3,
  modules: [
    {
      id: 7,
      title: 'Module one',
      position: 1,
      completed: 0,
      inProgress: 0,
      lessons: 2,
      percent: 0,
      remainingMinutes: 11,
    },
  ],
  nextLesson: null,
}

const text = () => plain(document.body.textContent ?? '')

describe('an outline count in Arabic', () => {
  beforeEach(() => {
    state.locale = 'ar'
  })
  afterEach(() => {
    cleanup()
  })

  it('reads the counted sentence instead of throwing', () => {
    render(<OutlineProgressView progress={progress} locale="ar" />)
    expect(text()).toContain('بقي 3 دقائق في المقرر')
    expect(text()).toContain('بقي 11 دقيقة هنا')
  })
})

describe('the same counts in English', () => {
  beforeEach(() => {
    state.locale = 'en'
  })
  afterEach(() => {
    cleanup()
  })

  it('keeps the English sentences exactly as they were', () => {
    render(<OutlineProgressView progress={progress} locale="en" />)
    expect(text()).toContain('3 minutes left in the course')
    expect(text()).toContain('11 minutes left here')
  })
})
