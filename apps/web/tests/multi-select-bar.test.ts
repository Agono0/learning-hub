/** TRW-103: the bulk-action bar's name, its zero state and its announcement wiring. */
import React from 'react'
import { readFileSync } from 'node:fs'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MultiSelectBar } from '../src/components/tasks/MultiSelectBar'

const noop = () => {}
const html = (count: number) =>
  renderToString(
    React.createElement(MultiSelectBar, {
      count,
      busy: false,
      onComplete: noop,
      onWontdo: noop,
      onClear: noop,
    }),
  ).replace(/<!-- -->/g, '')

describe('MultiSelectBar at zero', () => {
  it('renders nothing, so the bar is inserted and removed rather than hidden', () => {
    expect(html(0)).toBe('')
  })
})

describe('MultiSelectBar with a selection', () => {
  it('is a toolbar named with the count, and shows the same count as visible text', () => {
    const out = html(2)
    expect(out).toContain('role="toolbar"')
    expect(out).toContain('aria-label="2 tasks selected"')
    expect(out).toContain('2 selected')
  })

  it('keeps the three actions and the clear control with their accessible name', () => {
    const out = html(3)
    expect(out).toContain('Won’t do')
    expect(out).toContain('Complete')
    expect(out).toContain('aria-label="Clear selection"')
  })

  it('uses Latin digits for the count, as the Arabic and RTL line requires', () => {
    expect(html(12)).toContain('12 selected')
  })
})

describe('MultiSelectBar announcement wiring (TRW-103 acceptance: announced once)', () => {
  // Effects do not run during server rendering, so the announcement itself is
  // not exercised here; the Playwright case in the entry's test plan is not
  // written yet. This pins the wiring the announcement depends on.
  const source = readFileSync(
    new URL('../src/components/tasks/MultiSelectBar.tsx', import.meta.url),
    'utf8',
  )

  it('announces the count through the shared polite announcer', () => {
    expect(source).toContain("import { useAnnounce } from '@/ui/LiveAnnouncer'")
    expect(source).toMatch(/announce\(\s*t\(\s*'taskspanels\.multi-selected'/)
  })

  it('announces only when the count changes, not on every render', () => {
    expect(source).toContain('if (lastCount.current === count) return')
  })
})
