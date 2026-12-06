/** Section reset (SET-005): the confirm names the rows, and an unchanged section offers nothing. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { SectionResetView } from '../src/components/settings/SectionResetButton'
import type { ResetPlan } from '@learning-hub/core'

const { t } = createTranslator('en')
const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const noop = () => {}

const plan = (entries: ResetPlan['entries']): ResetPlan => ({
  section: 'study',
  entries,
  count: entries.length,
})

const two = plan([
  { id: 'study.new-cards-per-day', labelKey: 'settings.study.newCards.label', from: 40, to: 20 },
  { id: 'study.desired-retention', labelKey: 'settings.study.retention.label', from: 0.8, to: 0.9 },
])

describe('a section already at its defaults', () => {
  it('renders no button at all', () => {
    const out = html(
      React.createElement(SectionResetView, {
        plan: plan([]),
        t,
        open: false,
        onOpen: noop,
        onClose: noop,
        onConfirm: noop,
      }),
    )
    expect(out).toBe('')
  })
})

describe('a section that differs', () => {
  it('offers the reset and names the count', () => {
    const out = html(
      React.createElement(SectionResetView, {
        plan: two,
        t,
        open: true,
        onOpen: noop,
        onClose: noop,
        onConfirm: noop,
      }),
    )
    expect(out).toContain('Reset section')
    expect(out).toContain('2 settings will change.')
  })

  it('names every row that changes, with its old and new value', () => {
    const out = html(
      React.createElement(SectionResetView, {
        plan: two,
        t,
        open: true,
        onOpen: noop,
        onClose: noop,
        onConfirm: noop,
      }),
    )
    expect(out).toContain('40')
    expect(out).toContain('20')
    expect(out).toContain('0.8')
    expect(out).toContain('0.9')
  })

  it('says one setting in the singular', () => {
    const out = html(
      React.createElement(SectionResetView, {
        plan: plan([two.entries[0]!]),
        t,
        open: true,
        onOpen: noop,
        onClose: noop,
        onConfirm: noop,
      }),
    )
    expect(out).toContain('1 setting will change.')
  })

  it('does not open the confirm until the button is pressed', () => {
    const out = html(
      React.createElement(SectionResetView, {
        plan: two,
        t,
        open: false,
        onOpen: noop,
        onClose: noop,
        onConfirm: noop,
      }),
    )
    expect(out).toContain('Reset section')
    expect(out).not.toContain('Keep my settings')
  })
})
