import { describe, expect, it } from 'vitest'
import { continueCard, dismissForToday, isDismissedToday } from '../src/resume/home'
import type { RecentDocument } from '../src/resume/recent'

const doc = (
  id: string,
  openedAt: string,
  extra: Partial<RecentDocument> = {},
): RecentDocument => ({
  id,
  title: `Doc ${id}`,
  percent: 25,
  openedAt,
  ...extra,
})

describe('continue card', () => {
  const list = [doc('old', '2026-11-30T10:00:00Z'), doc('new', '2026-12-01T10:00:00Z')]

  it('shows the most recent document', () => {
    expect(continueCard(list, { today: '2026-12-01' })?.documentId).toBe('new')
  })

  it('skips a finished document', () => {
    expect(continueCard(list, { today: '2026-12-01', finishedIds: ['new'] })?.documentId).toBe(
      'old',
    )
  })

  it('is put away for the day and comes back the next day', () => {
    const dismissals = [dismissForToday('new', '2026-12-01')]
    expect(continueCard(list, { today: '2026-12-01', dismissals })?.documentId).toBe('old')
    expect(continueCard(list, { today: '2026-12-02', dismissals })?.documentId).toBe('new')
    expect(isDismissedToday(dismissals, 'new', '2026-12-01')).toBe(true)
    expect(isDismissedToday(dismissals, 'new', '2026-12-02')).toBe(false)
  })

  it('is absent in focus mode', () => {
    expect(continueCard(list, { today: '2026-12-01', focusMode: true })).toBeNull()
  })

  it('is absent when there is nothing to continue', () => {
    expect(continueCard([], { today: '2026-12-01' })).toBeNull()
    expect(continueCard(list, { today: '2026-12-01', finishedIds: ['new', 'old'] })).toBeNull()
  })
})
