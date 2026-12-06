/**
 * The day block list's remove button (spec 08.05): one block leaves the day, and the row says which
 * block its button removes. The list is also rendered where nothing may be written, so a list with no
 * handler has no button at all rather than a dead one.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { DayBlockList } from '../src/components/planner/DayBlockList'

const { t } = createTranslator('en')

const html = (el: React.ReactElement) =>
  renderToString(el)
    .replace(/<!-- -->/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')

const blocks = [
  { id: 11, date: '2026-12-07', startMinute: 540, endMinute: 600, minutes: 60, label: 'Algebra' },
  { id: 12, date: '2026-12-07', startMinute: 660, endMinute: 720, minutes: 60, label: null },
]

const view = (onDelete?: (block: { id: number }) => void) =>
  html(
    React.createElement(DayBlockList, {
      blocks,
      events: [],
      visibleCalendars: [],
      today: '2026-12-07',
      onDelete: onDelete as never,
    }),
  )

describe('DayBlockList remove button', () => {
  it('gives every block its own button, named after the block it removes', () => {
    const out = view(() => {})
    expect(out.match(/<button/g)?.length).toBe(2)
    expect(out).toContain(t('planner.day.blocksDeleteLabel', { label: 'Algebra' }))
    expect(out).toContain(
      t('planner.day.blocksDeleteLabel', { label: t('planner.day.blocksUntitled') }),
    )
  })

  it('renders no button where the list may not write', () => {
    const out = view(undefined)
    expect(out).not.toContain('<button')
    expect(out).toContain('Algebra')
  })
})
