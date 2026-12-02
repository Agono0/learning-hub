import { describe, expect, it } from 'vitest'
import { continueCard } from '../src/resume/home'
import type { RecentEntry } from '../src/resume/recent'

const recent: RecentEntry[] = [
  { docId: 'old', title: 'Old', percent: 10, openedAt: 1, pinned: false },
  { docId: 'new', title: 'New', percent: 60, openedAt: 9, pinned: false },
]

describe('continue card (RSM-004)', () => {
  it('shows the most recently opened document', () => {
    expect(continueCard(recent, { todayKey: '2026-12-02', focusMode: false })?.docId).toBe('new')
  })

  it('stays dismissed for the rest of the day it was dismissed on', () => {
    expect(
      continueCard(recent, { todayKey: '2026-12-02', dismissedOn: '2026-12-02', focusMode: false }),
    ).toBeNull()
  })

  it('comes back the next day', () => {
    expect(
      continueCard(recent, { todayKey: '2026-12-03', dismissedOn: '2026-12-02', focusMode: false })
        ?.docId,
    ).toBe('new')
  })

  it('does not appear in focus mode', () => {
    expect(continueCard(recent, { todayKey: '2026-12-02', focusMode: true })).toBeNull()
  })

  it('skips a finished document', () => {
    expect(
      continueCard(recent, { todayKey: '2026-12-02', focusMode: false, finishedDocIds: ['new'] })
        ?.docId,
    ).toBe('old')
  })

  it('carries the progress as text beside the bar', () => {
    const card = continueCard(recent, { todayKey: '2026-12-02', focusMode: false })!
    expect(card.textAlternative.params.percent).toBe('60')
  })
})
