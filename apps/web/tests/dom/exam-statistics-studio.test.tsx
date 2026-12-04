/**
 * The exam statistics screen's three states (spec 24/11 ARE-142, ARE-143, ARE-146).
 *
 * The route tests prove the payload; this proves the page reads it into something
 * a person can act on: no closed sitting says so instead of drawing zeros, a
 * single sitting shows its point and says a trend needs two, and a topic with too
 * few questions states the sample instead of a number that would be noise.
 */
import React from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ExamStatisticsView } from '../../src/components/exam-profiles/ExamStatisticsStudio'
import {
  emptyStatisticsFixture,
  singleSittingFixture,
  statisticsFixture,
} from '../helpers/exam-statistics-fixture'

const t = createTranslator('en').t

beforeEach(() => {
  cleanup()
})

describe('the exam statistics screen', () => {
  it('states that nothing has been sat yet instead of showing zeros', () => {
    render(<ExamStatisticsView data={emptyStatisticsFixture()} t={t} />)
    expect(screen.getByText(t('exam.statistics.empty.title'))).toBeTruthy()
    expect(screen.queryByTestId('exam-statistics-topics')).toBeNull()
    expect(screen.queryByTestId('exam-statistics-trend')).toBeNull()
  })

  it('shows a single sitting as a point and says a trend needs two', () => {
    render(<ExamStatisticsView data={singleSittingFixture()} t={t} />)
    expect(screen.getByTestId('exam-statistics-trend-single')).toBeTruthy()
    expect(screen.getByTestId('exam-statistics-trend')).toBeTruthy()
    expect(screen.getAllByRole('row').length).toBeGreaterThan(1)
  })

  it('prints each topic with its numbers, and marks the topic with too few questions', () => {
    render(<ExamStatisticsView data={statisticsFixture()} t={t} />)
    // Grammar: 23 right of 36 asked, shown as a percentage beside its bar.
    const grammar = screen.getByTestId('exam-statistics-topic-grammar')
    expect(grammar.textContent).toContain('36')
    expect(grammar.textContent).toContain('23')
    expect(grammar.textContent).toContain('64%')
    // Reading asked 9 questions, under the floor of 10: a stated sample, no number.
    const reading = screen.getByTestId('exam-statistics-topic-reading')
    expect(reading.textContent).toContain('9 of 10')
    expect(reading.textContent).not.toContain('56%')
  })

  it('lists the questions missed twice and leaves out the one missed once', () => {
    render(<ExamStatisticsView data={statisticsFixture()} t={t} />)
    expect(screen.getByTestId('exam-statistics-miss-10')).toBeTruthy()
    expect(screen.getByTestId('exam-statistics-miss-10').textContent).toContain('3')
    expect(screen.getByTestId('exam-statistics-miss-9')).toBeTruthy()
    // Card 7 was missed once: a mistake, not a pattern.
    expect(screen.queryByTestId('exam-statistics-miss-7')).toBeNull()
  })

  it('says where the numbers came from', () => {
    render(<ExamStatisticsView data={statisticsFixture()} t={t} />)
    expect(screen.getByTestId('exam-statistics-sources').textContent).toContain('3')
  })
})
