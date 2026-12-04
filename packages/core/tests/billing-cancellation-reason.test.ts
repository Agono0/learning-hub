import { describe, expect, it } from 'vitest'
import {
  CANCELLATION_REASONS,
  cancel,
  confirmScreen,
  noChurnScoring,
  reasonReport,
  storageBoundary,
  type Cancellation,
} from '../src/billing/cancellation-reason'

function cancellation(over: Partial<Cancellation> = {}): Cancellation {
  return {
    workspaceId: 'w1',
    cancelledAt: '2026-06-01T00:00:00Z',
    reasonChoice: 'price',
    reasonText: null,
    ...over,
  }
}

describe('an optional cancellation reason (XSV-001 and XSV-002)', () => {
  it('offers one optional question with a short honest list, and keeps cancel primary', () => {
    const screen = confirmScreen()
    expect(screen.optional).toBe(true)
    expect(screen.primaryAction).toBe('cancel the subscription')
    expect(screen.questionIsSecondary).toBe(true)
    expect(screen.choices).toEqual([...CANCELLATION_REASONS])
    expect(screen.choices).toContain('other')
  })

  it('cancels identically with and without an answer', () => {
    const answered = cancel({
      workspaceId: 'w1',
      at: '2026-06-01T00:00:00Z',
      reasonChoice: 'price',
      reasonText: 'too expensive',
    })
    const skipped = cancel({ workspaceId: 'w1', at: '2026-06-01T00:00:00Z' })
    expect(answered.cancelled).toBe(true)
    expect(skipped.cancelled).toBe(true)
    expect(answered.samePathWithOrWithoutAnswer).toBe(true)
    expect(skipped.samePathWithOrWithoutAnswer).toBe(true)
    expect(skipped.event.reasonChoice).toBeNull()
    expect(skipped.event.reasonText).toBeNull()
  })

  it('keeps the answer on the event and not on the person', () => {
    expect(storageBoundary().attachedTo).toBe('the cancellation event')
    expect(storageBoundary().notTo).toBe('the profile')
  })

  it('rejects a reason outside the stated list', () => {
    const odd = cancel({ workspaceId: 'w1', at: '2026-06-01T00:00:00Z', reasonChoice: 'vibes' })
    expect(odd.event.reasonChoice).toBeNull()
  })

  it('counts reasons over a stated period and states the sample size', () => {
    const report = reasonReport({
      cancellations: [
        cancellation(),
        cancellation({ workspaceId: 'w2', reasonChoice: 'project-ended' }),
        cancellation({ workspaceId: 'w3', reasonChoice: 'price', reasonText: 'renewal jumped' }),
        cancellation({
          workspaceId: 'w4',
          cancelledAt: '2025-01-01T00:00:00Z',
          reasonChoice: 'price',
        }),
      ],
      from: '2026-01-01T00:00:00Z',
      to: '2026-12-31T23:59:59Z',
    })
    expect(report.sampleSize).toBe(3)
    expect(report.counts).toEqual([
      { reason: 'price', count: 2 },
      { reason: 'project-ended', count: 1 },
    ])
    expect(report.freeTexts).toEqual([{ workspaceId: 'w3', text: 'renewal jumped' }])
    expect(report.sampleLine).toContain('3 cancellations in this period')
  })

  it('builds no churn score from the answers', () => {
    expect(noChurnScoring().exists).toBe(false)
    expect(noChurnScoring().why).toContain('surveillance with a polite face')
  })
})

describe('the free text on a cancellation is bounded', () => {
  it('cuts the text at CANCELLATION_TEXT_MAX and keeps the reason key in kebab-case', async () => {
    const { CANCELLATION_REASONS, CANCELLATION_TEXT_MAX, cancel } =
      await import('../src/billing/cancellation-reason')
    const out = cancel({
      workspaceId: 'w1',
      at: '2026-12-04T00:00:00.000Z',
      reasonChoice: 'missing-feature',
      reasonText: 'x'.repeat(CANCELLATION_TEXT_MAX + 50),
    })
    expect(out.event.reasonText?.length).toBe(CANCELLATION_TEXT_MAX)
    expect(out.event.reasonChoice).toBe('missing-feature')
    expect(CANCELLATION_REASONS).toEqual([
      'price',
      'missing-feature',
      'switching-tool',
      'project-ended',
      'other',
    ])
  })
})
