/**
 * @file apps/web/tests/feedback-studio-integration.test.ts
 * @description Integration tests for the Feedback Literacy & Formative
 * Assessment Studio: SSR rendering of the HUD, studio and page, and navigation
 * registration. The component computes from @learning-hub/core/feedback-studio
 * in the browser, so there is no API route to exercise here.
 */

import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { calculateFLMetrics, FeedbackStatementSchema } from '@learning-hub/core/feedback-studio'
import { FeedbackStudioHUD } from '../src/ui/FeedbackStudioHUD'
import { FeedbackStudio } from '../src/components/FeedbackStudio'
import FeedbackStudioPage from '../app/feedback-studio/page'
import { ALL_NAV_ITEMS } from '../src/components/nav'

const sampleStatements = [
  FeedbackStatementSchema.parse({
    id: 't1',
    text: 'The calculation in step 2 is incorrect: a sign was dropped.',
  }),
  FeedbackStatementSchema.parse({
    id: 't2',
    text: 'Strategy tip: estimate the magnitude before computing each step of the method.',
  }),
  FeedbackStatementSchema.parse({
    id: 't3',
    text: 'Check your answer against the boundary case to verify it.',
  }),
]

describe('Feedback Studio Web Integration', () => {
  it('renders FeedbackStudioHUD with all four metrics in server context', () => {
    const metrics = calculateFLMetrics(sampleStatements)
    const html = renderToString(
      React.createElement(FeedbackStudioHUD, {
        feedbackQualityIndex: metrics.feedbackQualityIndex,
        formativeAlignmentScore: metrics.formativeAlignmentScore,
        levelBalanceScore: metrics.levelBalanceScore,
        selfFocusSafetyScore: metrics.selfFocusSafetyScore,
        statementCount: metrics.statementCount,
      }),
    )
    expect(html).toContain('Feedback Quality Index')
    expect(html).toContain('Formative alignment')
    expect(html).toContain('Level balance')
    expect(html).toContain('Self-focus safety')
    expect(html).toContain('3 statements analyzed')
  })

  it('renders the FeedbackStudio with tabs and the practice scenario', () => {
    const html = renderToString(React.createElement(FeedbackStudio))
    expect(html).toContain('Practice')
    expect(html).toContain('Analyzer')
    expect(html).toContain('Deck')
    expect(html).toContain('Mathematics')
    expect(html).toContain('Confidence')
    expect(html).toContain('Commit answer')
  })

  it('renders the Next.js page entrypoint without crashing', () => {
    const html = renderToString(React.createElement(FeedbackStudioPage))
    expect(html).toContain('Feedback Studio')
    expect(html).toContain('Practice')
  })

  it('registers /feedback-studio in the navigation model', () => {
    const item = ALL_NAV_ITEMS.find((i) => i.href === '/feedback-studio')
    expect(item).toBeDefined()
    expect(item?.label).toBe('Feedback Studio')
    expect(item?.icon).toBeDefined()
  })
})
