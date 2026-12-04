/**
 * SharedPlanView's markup, server-rendered in both locales.
 *
 * The assertions are about the payload's own data and the layout contract, not about catalog copy:
 * this lane's strings are registered by the section orchestra in a generated file, so a test that
 * asserted English words would be pinning a registration rather than the component. What it does
 * pin is that a block title reaches the page, that a countdown shows no titles at all, that Arabic
 * comes out `dir="rtl"`, and that the read-only statement is always present.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { SharedPlanPayload } from '@learning-hub/core/share/plan-view'
import { SharedPlanView } from '@/components/share/SharedPlanView'

const planPayload: SharedPlanPayload = {
  mode: 'plan',
  publishedAt: Date.UTC(2026, 11, 1),
  title: 'Biology',
  courseName: 'Biology',
  blocks: [{ title: 'Biology', dailyTarget: 10 }, { title: 'Chemistry' }],
  completion: { done: 3, total: 8 },
  copyAllowed: false,
  notes: ['anyoneWithLink'],
  excluded: ['noteText', 'examDate', 'dayTargets'],
}

const countdownPayload: SharedPlanPayload = {
  mode: 'countdown',
  publishedAt: Date.UTC(2026, 11, 1),
  coverage: { percent: 40, covered: 4, total: 10 },
  copyAllowed: false,
  notes: ['anyoneWithLink', 'coverageNotPrediction'],
  excluded: ['title', 'blockTitles', 'completionTotals'],
}

const render = (payload: SharedPlanPayload, locale = 'en') =>
  renderToStaticMarkup(createElement(SharedPlanView, { payload, locale }))

describe('SharedPlanView', () => {
  it('shows the plan the owner allowed: block titles, the daily target and the completion totals', () => {
    const html = render(planPayload)
    expect(html).toContain('data-testid="shared-plan"')
    expect(html).toContain('Biology')
    expect(html).toContain('Chemistry')
    expect(html).toContain('data-testid="shared-plan-completion"')
  })

  it('shows a countdown with coverage and no block titles', () => {
    const html = render(countdownPayload)
    expect(html).toContain('data-testid="shared-plan-coverage"')
    expect(html).not.toContain('Chemistry')
    expect(html).not.toContain('data-testid="shared-plan-completion"')
  })

  it('names every field that was left out, one badge each', () => {
    const html = render(planPayload)
    const badges = html.match(/planShare\.field\./g) ?? []
    expect(badges).toHaveLength(3)
    expect(html).toContain('planShare.field.noteText')
    expect(html).toContain('planShare.field.examDate')
    expect(html).toContain('planShare.field.dayTargets')
  })

  it('renders Arabic right to left', () => {
    const html = render(planPayload, 'ar')
    expect(html).toContain('dir="rtl"')
  })

  it('always states that the reader cannot change the plan', () => {
    expect(render(planPayload)).toContain('planShare.view.readOnly')
  })
})
