/**
 * Server render of the exam statistics screen in both languages (spec 24/11
 * ARE-142, ARB-003): the numbers read the same in English and Arabic, the Arabic
 * screen says its own words rather than falling back to English, and no message
 * key ever reaches the page.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ExamStatisticsView } from '../src/components/exam-profiles/ExamStatisticsStudio'
import {
  emptyStatisticsFixture,
  singleSittingFixture,
  statisticsFixture,
} from './helpers/exam-statistics-fixture'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('ExamStatisticsView', () => {
  it('renders the topics, the trend and the repeated misses in English', () => {
    const { t } = createTranslator('en')
    const out = html(React.createElement(ExamStatisticsView, { data: statisticsFixture(), t }))
    expect(out).toContain('Topics')
    expect(out).toContain('Grammar')
    expect(out).toContain('64%')
    expect(out).toContain('Questions you keep missing')
    expect(out).toContain('Too few questions to show a number yet (9 of 10)')
    // The source line states the sample the numbers came from.
    expect(out).toContain('Read from 3 closed sittings, oldest first.')
    expect(out).not.toContain('exam.statistics.')
  })

  it('renders the same numbers in Arabic, with the Arabic copy and no English fallback', () => {
    const { t } = createTranslator('ar')
    const out = html(
      React.createElement(ExamStatisticsView, { data: statisticsFixture(), t, arabic: true }),
    )
    expect(out).toContain('المواضيع')
    expect(out).toContain('القواعد')
    expect(out).toContain('64%')
    expect(out).toContain('أسئلة تخطئ فيها مرارا')
    // Section names come from `nameAr`, never the English label.
    expect(out).toContain('القراءة')
    expect(out).not.toContain('Grammar')
    expect(out).not.toContain('exam.statistics.')
  })

  it('states a single sitting without a line, in both languages', () => {
    for (const locale of ['en', 'ar'] as const) {
      const { t } = createTranslator(locale)
      const out = html(React.createElement(ExamStatisticsView, { data: singleSittingFixture(), t }))
      expect(out).toContain(t('exam.statistics.trend.single'))
      expect(out).not.toContain('exam.statistics.')
    }
  })

  it('states an empty result, and offers the way out of it', () => {
    const { t } = createTranslator('en')
    const out = html(React.createElement(ExamStatisticsView, { data: emptyStatisticsFixture(), t }))
    expect(out).toContain('No closed sittings yet')
    expect(out).toContain('/exam-sim/profiles')
    expect(out).not.toContain('exam.statistics.')
  })
})
