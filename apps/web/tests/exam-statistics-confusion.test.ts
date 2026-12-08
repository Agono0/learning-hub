/**
 * ARE-144: the exam statistics page names the pairs one exam produced.
 *
 * The pairs themselves are core's (`exam-confusion-pairs.test.ts`). This proves
 * the panel shows both cards of a pair, how often they were missed together, and
 * the count of pairs past the cap rather than dropping them silently.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'

vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: () => 'en',
  readStoredSetting: () => 'en',
}))

import { ConfusionPanel } from '../src/components/exam-profiles/ExamStatisticsStudio'

const t = createTranslator('en').t

const pair = (a: number, b: number, count: number) => ({
  cardIdA: a,
  cardIdB: b,
  previewA: `Card ${a}`,
  previewB: `Card ${b}`,
  failCoOccurrenceCount: count,
  interferenceProbability: 0.7,
  contrastPrompt: `What separates card ${a} from card ${b}?`,
})

const render = (confusion: {
  pairs: ReturnType<typeof pair>[]
  total: number
  hidden: number
}) => renderToStaticMarkup(React.createElement(ConfusionPanel, { t, confusion }))

describe('the confusion panel', () => {
  it('shows both cards of a pair and how often they were missed together', () => {
    const out = render({ pairs: [pair(1, 2, 3)], total: 1, hidden: 0 })
    expect(out).toContain('Card 1')
    expect(out).toContain('Card 2')
    expect(out).toContain(t('exam.statistics.confusion.missed', { count: 3 }))
    expect(out).not.toContain(t('exam.statistics.confusion.capped', { shown: 1, more: 1 }))
  })

  it('counts the pairs past the cap instead of dropping them', () => {
    const out = render({ pairs: [pair(1, 2, 2)], total: 21, hidden: 20 })
    expect(out).toContain(t('exam.statistics.confusion.capped', { shown: 1, more: 20 }))
  })
})
