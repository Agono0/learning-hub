/**
 * Section 6 slice U (SET-3): the settings section lists the four rows with their words, and the
 * flow frame shows the step hint only when the setting is on and the flow names a budgeted task.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it } from 'vitest'
import { CognitivePrefsSection } from '../app/settings/sections/CognitivePrefsSection'
import { FlowProgress } from '@/components/cognitive/FlowFrame'
import { RECENT_VALUES_KEY, readRecentStore, rememberRecentValue } from '@/lib/recent-values'

describe('CognitivePrefsSection', () => {
  it('lists the four switches', () => {
    const html = renderToStaticMarkup(React.createElement(CognitivePrefsSection))
    for (const label of [
      'Calm screens',
      'Forgiving input',
      'Remember recent values',
      'Show how many steps a task takes',
    ])
      expect(html).toContain(label)
  })
})

describe('FlowProgress step hint', () => {
  it('stays hidden while the setting is off (the default)', () => {
    const html = renderToStaticMarkup(
      React.createElement(FlowProgress, { flow: { step: 1, total: 2 }, taskId: 'capture.note' }),
    )
    expect(html).not.toContain('flow-step-hint')
  })
})

describe('recent values store', () => {
  beforeEach(() => {
    const data = new Map<string, string>()
    ;(globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => void data.set(k, v),
      },
    }
  })
  it('remembers newest first and survives a malformed value', () => {
    rememberRecentValue('tag.color', '#111111')
    rememberRecentValue('tag.color', '#222222')
    expect(readRecentStore()['tag.color']?.map((e) => e.value)).toEqual(['#222222', '#111111'])
    ;(
      globalThis as unknown as { window: { localStorage: { setItem(k: string, v: string): void } } }
    ).window.localStorage.setItem(RECENT_VALUES_KEY, '[1]')
    expect(readRecentStore()).toEqual({})
  })
})
